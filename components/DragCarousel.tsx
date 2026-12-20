'use client'

import { useEffect } from 'react'
import { isHeld, pickSnap, projectScroll, springAt, velocityFrom, type Sample } from '@/lib/carousel'

// 결과 장면 캐러셀 (라스트원, 2026-12-20 지영님 요청: 끌어서 넘기기)
// - 마우스로 잡고 끌면 손을 따라 1:1로 움직이고, 놓으면 던진 빠르기를 이어받아 가장 가까운 장에 멈춘다.
// - 움직이는 중에 다시 잡으면 그 자리에서 바로 멈춘다.
// - 손가락(터치)·트랙패드·키보드 화살표는 브라우저 기본 스크롤을 그대로 쓴다.
// - 움직임 줄이기를 켠 사람에게는 미끄러지지 않고 바로 그 장으로 간다.
const DRAG_START = 6 // 이만큼 움직여야 끌기로 본다 (그냥 누른 것과 구분)

export default function DragCarousel() {
  useEffect(() => {
    const rows = [...document.querySelectorAll<HTMLElement>('.case-cols .shots.scroll .row')]
    if (!rows.length) return
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const cleanups: (() => void)[] = []

    for (const row of rows) {
      // 키보드로도 넘길 수 있게 (화살표 키는 브라우저 기본 스크롤)
      if (!row.hasAttribute('tabindex')) row.tabIndex = 0
      const caption = row.closest('figure')?.querySelector('figcaption')?.textContent?.trim()
      row.setAttribute('role', 'region')
      if (caption) row.setAttribute('aria-label', caption)

      let anim = 0
      let pointer: number | null = null
      let startX = 0
      let startScroll = 0
      let dragging = false
      let justDragged = false
      let samples: Sample[] = []

      const stop = () => {
        cancelAnimationFrame(anim)
        anim = 0
      }

      const snapPoints = () => {
        const max = row.scrollWidth - row.clientWidth
        const pad = parseFloat(getComputedStyle(row).scrollPaddingLeft) || 0
        const left = row.getBoundingClientRect().left
        const points = [...row.children].map(c => c.getBoundingClientRect().left - left + row.scrollLeft - pad)
        return [...new Set([...points, max].map(p => Math.round(Math.min(Math.max(p, 0), max))))]
      }

      const settle = (velocity: number) => {
        const from = row.scrollLeft
        const to = pickSnap(snapPoints(), from + projectScroll(velocity))
        if (reducedMotion) {
          row.scrollLeft = to
          row.style.scrollSnapType = ''
          return
        }
        const t0 = performance.now()
        const tick = (now: number) => {
          const t = (now - t0) / 1000
          const x = springAt(t, from, to, velocity)
          if ((t > 0.1 && Math.abs(x - to) < 0.5) || t > 1.5) {
            row.scrollLeft = to
            row.style.scrollSnapType = ''
            anim = 0
            return
          }
          row.scrollLeft = x
          anim = requestAnimationFrame(tick)
        }
        anim = requestAnimationFrame(tick)
      }

      const onDown = (e: PointerEvent) => {
        if (!isHeld(e)) return
        stop() // 움직이는 중이면 지금 자리에서 잡는다
        pointer = e.pointerId
        startX = e.clientX
        startScroll = row.scrollLeft
        dragging = false
        samples = [{ x: row.scrollLeft, t: e.timeStamp }]
      }

      const onMove = (e: PointerEvent) => {
        if (pointer !== e.pointerId) return
        // 버튼을 뗐는데 떼는 순간을 못 받았으면(띠 밖에서 뗀 경우 등) 여기서 끝낸다: 올리기만 해서는 안 움직인다
        if (!isHeld(e)) return onUp(e)
        const dx = e.clientX - startX
        if (!dragging) {
          if (Math.abs(dx) < DRAG_START) return
          dragging = true
          try {
            row.setPointerCapture(e.pointerId) // 띠 밖으로 나가도 계속 따라오게
          } catch {}
          row.classList.add('is-dragging')
          row.style.scrollSnapType = 'none' // 끄는 동안 브라우저가 장에 붙이지 않게
          startX = e.clientX
          startScroll = row.scrollLeft
        }
        row.scrollLeft = startScroll - (e.clientX - startX)
        samples.push({ x: row.scrollLeft, t: e.timeStamp })
        if (samples.length > 12) samples.shift()
      }

      const onUp = (e: PointerEvent) => {
        if (pointer !== e.pointerId) return
        pointer = null
        if (!dragging) return
        dragging = false
        justDragged = true
        row.classList.remove('is-dragging')
        if (row.hasPointerCapture(e.pointerId)) row.releasePointerCapture(e.pointerId)
        // 손을 뗀 순간도 넣는다: 멈췄다가 놓으면 던지지 않은 것으로 본다
        samples.push({ x: row.scrollLeft, t: e.timeStamp })
        settle(e.type === 'pointercancel' ? 0 : velocityFrom(samples))
      }

      // 끌고 놓은 직후의 클릭은 무시 (링크·영상이 눌리지 않게)
      const onClick = (e: MouseEvent) => {
        if (!justDragged) return
        justDragged = false
        e.preventDefault()
        e.stopPropagation()
      }
      const clearClick = () => setTimeout(() => (justDragged = false), 0)
      const noNativeDrag = (e: DragEvent) => e.preventDefault()

      row.addEventListener('pointerdown', onDown)
      row.addEventListener('pointermove', onMove)
      // 띠 밖에서 버튼을 떼도 알아채도록 창 전체에서 듣는다
      window.addEventListener('pointerup', onUp)
      window.addEventListener('pointercancel', onUp)
      row.addEventListener('pointerup', clearClick)
      row.addEventListener('click', onClick, true)
      row.addEventListener('dragstart', noNativeDrag)
      row.addEventListener('wheel', stop, { passive: true })
      row.addEventListener('touchstart', stop, { passive: true })

      cleanups.push(() => {
        stop()
        row.removeEventListener('pointerdown', onDown)
        row.removeEventListener('pointermove', onMove)
        window.removeEventListener('pointerup', onUp)
        window.removeEventListener('pointercancel', onUp)
        row.removeEventListener('pointerup', clearClick)
        row.removeEventListener('click', onClick, true)
        row.removeEventListener('dragstart', noNativeDrag)
        row.removeEventListener('wheel', stop)
        row.removeEventListener('touchstart', stop)
      })
    }

    return () => cleanups.forEach(f => f())
  }, [])

  return null
}
