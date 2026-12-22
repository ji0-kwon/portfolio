'use client'

import { useEffect, type RefObject } from 'react'
import { clamp01 } from '@/lib/motion'
import {
  SPRING_RESPONSE,
  decide,
  nearestStop,
  nearly,
  project,
  releaseVelocity,
  rubberband,
  settled,
  springStep,
  stepResponse,
  swipeTarget,
  wheelAction,
} from '@/lib/steps'

/** 휠 신호가 이만큼(ms) 끊겼다가 다시 오면 새 스크롤 한 번으로 본다 (트랙패드 관성은 끊기지 않고 이어진다) */
const QUIET = 150
/** 손가락을 놓는 속도가 이보다 빠르면 이만큼으로 줄인다 (px/s) */
const MAX_V = 8000
/** 브라우저에 맡긴 손가락 스크롤이 이만큼(ms) 멈춰 있으면, 장면 사이에 서 있는지 보고 가까운 장면으로 맞춘다 */
const SETTLE_IDLE = 120

/** 손가락 하나로 장면을 잡고 있는 동안의 기록 */
type Drag = {
  /** 잡은 순간의 손가락 위치와 스크롤 위치 */
  fingerY: number
  scrollY: number
  /** 잡은 순간 가장 가까운 멈춤: 이 장면에서 한 장면만 넘긴다 */
  anchor: number
  /** About 쪽(장면 끝 아래)에서 잡았는지 */
  below: boolean
  /** 손가락이 가리키는 스크롤 위치(끝에서 덜 따라오기 전)와 그 기록 */
  raw: number
  samples: { t: number; y: number }[]
}

/**
 * 첫 화면 장면 구간에서는 휠 한 칸·트랙패드 한 번·화면 한 번 밀기·↓/스페이스가 다음 장면으로 넘긴다.
 * 휠·키보드는 누르는 순간 바로 움직이기 시작하는 스프링으로 넘기고, 거의 다 왔을 때 다시 굴리면 기다리지 않고 이어서 넘긴다 (2026-12-21).
 * 휴대폰에서는 누르는 동안 장면이 손가락을 그대로 따라오고, 놓으면 그 속도를 이어받아 스프링으로
 * 다음 장면에 멈춘다. 넘어가는 도중에 다시 잡을 수 있다 (애플식, 2026-12-18 지영님 요청).
 * 장면 끝(해변) 다음부터는 보통 스크롤. 움직임 줄이기를 켠 사람에게는 아무것도 바꾸지 않는다.
 */
export function useSceneSteps(sectionRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const section = sectionRef.current
    if (!section) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)')

    let anim = 0
    // 스프링으로 가는 곳(aim)과 출발한 곳(from), 지금 속도(px/s)
    let aim = 0
    let from = 0
    let sv = 0
    // 휠: 마지막 신호 시각, 이번 스크롤(관성 포함)로 이미 한 장면을 넘겼는지
    let lastWheel = -Infinity
    let used = false
    // 터치 한 번: 시작 손가락 위치, 이 터치를 장면 넘김으로 쓸지(null = 아직 모름), 잡고 있는 장면
    let touchY: number | null = null
    let owned: boolean | null = null
    let drag: Drag | null = null
    // 브라우저 스크롤에 맡긴 터치가 끝났는지 (끝나고 멈추면 장면 사이에 서 있지 않게 맞춘다)
    let nativeTouch = false
    let settleTimer = 0

    const bounds = () => {
      const start = section.getBoundingClientRect().top + window.scrollY
      return { start, end: start + section.offsetHeight - window.innerHeight }
    }
    const progress = (y: number, start: number, end: number) => clamp01((y - start) / (end - start || 1))
    const cancel = () => {
      cancelAnimationFrame(anim)
      anim = 0
    }

    /** 지금 위치와 속도(px/s)에서 이어서, 출렁임 없는 스프링으로 y1에 멈춘다 */
    const springTo = (y1: number, v0: number, response = SPRING_RESPONSE) => {
      cancel()
      let x = window.scrollY
      sv = v0
      aim = y1
      from = x
      let last = performance.now()
      const frame = (now: number) => {
        // 스프링 식이 정확해서 한 장면이 늦게 그려져도(느린 휴대폰) 속도가 늦어지지 않는다
        const dt = Math.max(0, now - last) / 1000
        last = now
        ;({ x, v: sv } = springStep(x, sv, y1, dt, response))
        if (settled(x, sv, y1)) {
          window.scrollTo({ top: y1, behavior: 'instant' })
          anim = 0
          return
        }
        window.scrollTo({ top: x, behavior: 'instant' })
        anim = requestAnimationFrame(frame)
      }
      anim = requestAnimationFrame(frame)
    }

    /** 휠·키보드: 장면 to로 넘긴다. 넘기던 중이면 그 속도를 이어서 간다 */
    const stepTo = (to: number) => {
      const { start, end } = bounds()
      // 첫 화면 ↔ 키워드 장면은 파도가 보이게 조금 느리게 (2026-12-22 지영님 C안)
      springTo(start + to * (end - start), anim !== 0 ? sv : 0, stepResponse(progress(window.scrollY, start, end), to))
    }

    const stop = () => {
      cancel()
      nativeTouch = false
      clearTimeout(settleTimer)
    }

    const onWheel = (e: WheelEvent) => {
      if (still.matches || e.ctrlKey || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return
      const now = performance.now()
      if (now - lastWheel > QUIET) used = false
      lastWheel = now
      const { start, end } = bounds()
      const y = window.scrollY
      const moving = anim !== 0
      const delta = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1)
      // 넘기는 중이면 지금 위치 대신 가는 곳에서 다음 장면을 고른다
      const step = decide(moving ? aim : y, start, end, delta)
      const action = wheelAction({
        used,
        moving,
        nearly: moving && nearly(y, from, aim),
        inZone: y <= end + 1,
        hasStep: step !== null,
        delta,
      })
      if (action === 'pass') return
      e.preventDefault()
      if (action === 'use') used = true
      if (action !== 'step' || !step) return
      used = true
      stepTo(step.to)
    }

    const grab = (fingerY: number) => {
      const { start, end } = bounds()
      const y = window.scrollY
      drag = {
        fingerY,
        scrollY: y,
        anchor: nearestStop(progress(y, start, end)),
        below: y > end + 1,
        raw: y,
        samples: [{ t: performance.now(), y }],
      }
    }

    /** 손가락을 놓았다: 민 거리 + 놓는 속도로 더 갈 거리로 멈출 장면을 정하고, 그 속도 그대로 이어서 간다 */
    const letGo = (v: number) => {
      const d = drag
      drag = null
      if (!d) return
      const { start, end } = bounds()
      if (d.below) {
        // About 쪽에서 올라와 장면 끝을 넘었으면 해변 장면에서 멈춘다
        if (window.scrollY < end) springTo(end, v)
        return
      }
      const to = swipeTarget(d.anchor, d.raw - d.scrollY + project(v))
      springTo(start + to * (end - start), v)
    }

    const onTouchStart = (e: TouchEvent) => {
      clearTimeout(settleTimer)
      nativeTouch = false
      if (still.matches || e.touches.length !== 1) {
        // 두 손가락(확대 등)이 닿으면 잡고 있던 장면은 가까운 곳에 내려놓는다
        if (drag) letGo(0)
        touchY = null
        owned = null
        return
      }
      touchY = e.touches[0].clientY
      owned = null
      drag = null
      // 넘어가는 도중에 다시 잡으면 그 자리에서 멈추고, 이제부터 손가락을 따라온다
      if (anim !== 0) {
        cancel()
        owned = true
        grab(touchY)
      }
    }

    const onTouchMove = (e: TouchEvent) => {
      if (still.matches || touchY === null || e.touches.length !== 1 || owned === false) return
      const fingerY = e.touches[0].clientY
      if (owned === null) {
        const dy = touchY - fingerY
        if (dy === 0) return
        const { start, end } = bounds()
        // 처음 움직인 방향으로 이 터치를 장면 넘김으로 쓸지 정한다 (정하지 않으면 브라우저가 먼저 스크롤해 버린다)
        owned = decide(window.scrollY, start, end, dy) !== null
        if (!owned) {
          nativeTouch = true
          return
        }
        grab(touchY)
      }
      e.preventDefault()
      const d = drag
      if (!d) return
      const { start, end } = bounds()
      // 손가락과 장면이 1:1로 함께 움직인다. 장면 끝(해변)을 넘으면 갈수록 덜 따라온다
      d.raw = d.scrollY + (d.fingerY - fingerY)
      let y = d.raw
      if (!d.below && y > end) y = end + rubberband(y - end, window.innerHeight)
      window.scrollTo({ top: Math.max(start, y), behavior: 'instant' })
      const now = performance.now()
      d.samples.push({ t: now, y: d.raw })
      while (d.samples.length > 2 && now - d.samples[0].t > 150) d.samples.shift()
    }

    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length > 0) return
      if (owned && drag) {
        const v = releaseVelocity(drag.samples, performance.now())
        letGo(Math.max(-MAX_V, Math.min(MAX_V, v)))
      }
      touchY = null
      owned = null
    }

    // 브라우저에 맡긴 손가락 스크롤(관성 포함)이 장면 사이에서 멈추면 가까운 장면으로 맞춘다
    const settle = () => {
      if (!nativeTouch || touchY !== null || anim !== 0) return
      nativeTouch = false
      const { start, end } = bounds()
      const y = window.scrollY
      if (y <= start + 1 || y >= end - 1) return
      const p = progress(y, start, end)
      const to = nearestStop(p)
      if (Math.abs(to - p) * (end - start) < 1) return
      springTo(start + to * (end - start), 0)
    }
    const onScroll = () => {
      if (!nativeTouch || touchY !== null || anim !== 0) return
      clearTimeout(settleTimer)
      settleTimer = window.setTimeout(settle, SETTLE_IDLE)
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
      const moving = anim !== 0
      // 넘기는 중에 또 누르면 가는 곳에서 한 장면 더 (키는 관성이 없어 누른 만큼 넘긴다)
      const step = decide(moving ? aim : window.scrollY, start, end, down ? window.innerHeight : -window.innerHeight)
      if (!step) {
        if (moving && window.scrollY <= end + 1) e.preventDefault()
        return
      }
      e.preventDefault()
      stepTo(step.to)
    }

    // 메뉴 링크를 누르면 넘기던 장면을 멈추고 메뉴 이동에 맡긴다
    const onClick = (e: MouseEvent) => {
      if ((e.target as Element | null)?.closest?.('a[href^="#"]')) stop()
    }

    window.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchmove', onTouchMove, { passive: false })
    window.addEventListener('touchend', onTouchEnd, { passive: true })
    window.addEventListener('touchcancel', onTouchEnd, { passive: true })
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('keydown', onKey)
    document.addEventListener('click', onClick, true)
    return () => {
      stop()
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchmove', onTouchMove)
      window.removeEventListener('touchend', onTouchEnd)
      window.removeEventListener('touchcancel', onTouchEnd)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('click', onClick, true)
    }
  }, [sectionRef])
}
