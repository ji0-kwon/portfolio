'use client'

import { useEffect, type RefObject } from 'react'
import { decide, ease, stepMs } from '@/lib/steps'

/** 넘김이 끝난 뒤 이만큼 스크롤 신호가 끊겨야 다음 넘김을 받는다 (트랙패드 관성 때문에 두 장면씩 건너뛰지 않게) */
const QUIET = 180
/** 휴대폰에서 이만큼 밀어야 한 장면 넘긴다 */
const SWIPE = 30

/**
 * 첫 화면 장면 구간에서는 휠 한 칸·트랙패드 한 번·화면 한 번 밀기·↓/스페이스가 다음 장면으로 넘긴다.
 * 장면 끝(해변) 다음부터는 보통 스크롤. 움직임 줄이기를 켠 사람에게는 아무것도 바꾸지 않는다.
 */
export function useSceneSteps(sectionRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const section = sectionRef.current
    if (!section) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)')

    let anim = 0
    let lockUntil = 0
    // 터치 한 번: 시작 위치, 이 터치를 장면 넘김으로 쓸지(null = 아직 모름), 이미 넘겼는지
    let touchY: number | null = null
    let touchStep: boolean | null = null
    let touchDone = false

    const bounds = () => {
      const start = section.getBoundingClientRect().top + window.scrollY
      return { start, end: start + section.offsetHeight - window.innerHeight }
    }
    const locked = (now: number) => anim !== 0 || now < lockUntil

    const go = (to: number) => {
      const { start, end } = bounds()
      const y0 = window.scrollY
      const y1 = start + to * (end - start)
      const from = (y0 - start) / (end - start || 1)
      const ms = stepMs(Math.min(1, Math.max(0, from)), to)
      const t0 = performance.now()
      cancelAnimationFrame(anim)
      const frame = (now: number) => {
        const k = Math.min(1, (now - t0) / ms)
        window.scrollTo({ top: y0 + (y1 - y0) * ease(k), behavior: 'instant' })
        anim = k < 1 ? requestAnimationFrame(frame) : 0
      }
      anim = requestAnimationFrame(frame)
      lockUntil = t0 + ms + QUIET
    }

    const stop = () => {
      cancelAnimationFrame(anim)
      anim = 0
      lockUntil = 0
    }

    const onWheel = (e: WheelEvent) => {
      if (still.matches || e.ctrlKey || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return
      const now = performance.now()
      const { start, end } = bounds()
      const y = window.scrollY
      const delta = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1)
      if (locked(now)) {
        // 넘기는 중이거나 관성이 남은 동안: 장면 구간 안의 신호는 삼키고 조용해질 때까지 기다린다
        if (anim !== 0 || y <= end + 1) {
          e.preventDefault()
          lockUntil = Math.max(lockUntil, now + QUIET)
        }
        return
      }
      const step = decide(y, start, end, delta)
      if (!step) return
      e.preventDefault()
      // 트랙패드를 살짝 스친 정도는 넘기지 않는다
      if (Math.abs(delta) < 3) return
      go(step.to)
    }

    const onTouchStart = (e: TouchEvent) => {
      touchY = e.touches.length === 1 ? e.touches[0].clientY : null
      touchStep = null
      touchDone = false
    }
    const onTouchMove = (e: TouchEvent) => {
      if (still.matches || touchY === null || e.touches.length !== 1 || touchStep === false) return
      if (anim !== 0) {
        e.preventDefault()
        return
      }
      const dy = touchY - e.touches[0].clientY
      if (touchStep === null) {
        if (dy === 0) return
        const { start, end } = bounds()
        // 처음 움직인 방향으로 이 터치를 장면 넘김으로 쓸지 정한다 (정하지 않으면 브라우저가 먼저 스크롤해 버린다)
        touchStep = decide(window.scrollY, start, end, dy) !== null
        if (!touchStep) return
      }
      e.preventDefault()
      if (touchDone || Math.abs(dy) < SWIPE) return
      const { start, end } = bounds()
      const step = decide(window.scrollY, start, end, dy)
      if (step) go(step.to)
      touchDone = true
    }

    const onKey = (e: KeyboardEvent) => {
      if (still.matches || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return
      // 링크·버튼에 초점이 있으면 스페이스 등은 그 요소의 것
      const focus = document.activeElement
      if (focus && focus !== document.body && !section.contains(focus)) return
      const down = e.key === 'ArrowDown' || e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey)
      const up = e.key === 'ArrowUp' || e.key === 'PageUp' || (e.key === ' ' && e.shiftKey)
      if (!down && !up) return
      const { start, end } = bounds()
      if (anim !== 0) {
        if (window.scrollY <= end + 1) e.preventDefault()
        return
      }
      const step = decide(window.scrollY, start, end, down ? window.innerHeight : -window.innerHeight)
      if (!step) return
      e.preventDefault()
      go(step.to)
    }

    // 메뉴 링크를 누르면 넘기던 장면을 멈추고 메뉴 이동에 맡긴다
    const onClick = (e: MouseEvent) => {
      if ((e.target as Element | null)?.closest?.('a[href^="#"]')) stop()
    }

    window.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchmove', onTouchMove, { passive: false })
    window.addEventListener('keydown', onKey)
    document.addEventListener('click', onClick, true)
    return () => {
      stop()
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchmove', onTouchMove)
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('click', onClick, true)
    }
  }, [sectionRef])
}
