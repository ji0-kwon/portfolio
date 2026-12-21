'use client'

import { useEffect, type RefObject } from 'react'
import { approach } from '@/lib/motion'
import { CALM_AWAY, calm, glyphBox, kick, overText, rippleAt, settled } from '@/lib/ripple'

/**
 * 마우스가 첫 화면 큰 제목의 글자 위에서 움직이면 제목이 물결처럼 일렁인다 (2026-12-21 지영님 요청).
 * 마우스가 있는 화면(PC)에서, 움직임 줄이기가 꺼져 있을 때만. 필터도 globals.css가 같은 조건에서만 씌운다.
 * 글자 위인지는 글자 한 자 한 자가 실제로 칠해지는 칸으로 잰다 (띄어쓰기·줄 간격·짧은 줄 옆은 빠진다).
 * 두 번째 화면 글이 같은 자리에 투명하게 겹쳐 있어서 마우스가 닿는 요소로는 알 수 없어 직접 잰다.
 * 글자를 벗어나면 0.3초 안에 잦아들고, 다 잦아들면 그리기를 멈춘다.
 */
export function useTitleRipple(
  sectionRef: RefObject<HTMLElement | null>,
  stageRef: RefObject<HTMLDivElement | null>,
  titleRef: RefObject<HTMLHeadingElement | null>,
  turbRef: RefObject<SVGFETurbulenceElement | null>,
  dispRef: RefObject<SVGFEDisplacementMapElement | null>,
) {
  useEffect(() => {
    const section = sectionRef.current
    const stage = stageRef.current
    const title = titleRef.current
    const turb = turbRef.current
    const disp = dispRef.current
    if (!section || !stage || !title || !turb || !disp) return

    const able = window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)')
    let energy = 0
    let amp = 0
    let t = 0
    let last = 0
    let raf = 0
    let px = -1
    let py = -1
    let font = 180
    let over = false
    // 글자 칸들 (제목 왼쪽 위 기준). 처음 마우스가 올 때 재고, 화면 크기나 글꼴이 바뀌면 다시 잰다
    let glyphs: ReturnType<typeof glyphBox>[] | null = null

    const measure = () => {
      const out: ReturnType<typeof glyphBox>[] = []
      const ctx = document.createElement('canvas').getContext('2d')
      if (!ctx) return out
      const cs = getComputedStyle(title)
      const size = parseFloat(cs.fontSize) || 180
      const origin = title.getBoundingClientRect()
      const range = document.createRange()
      const walker = document.createTreeWalker(title, NodeFilter.SHOW_TEXT)
      let prev = ' '
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const text = node.textContent ?? ''
        const italic = node.parentElement ? getComputedStyle(node.parentElement).fontStyle === 'italic' : false
        ctx.font = `${italic ? 'italic ' : ''}${cs.fontWeight} ${size}px ${cs.fontFamily}`
        for (let i = 0; i < text.length; i++) {
          const c = text[i]
          const wordStart = /\s/.test(prev)
          prev = c
          if (/\s/.test(c)) continue
          range.setStart(node, i)
          range.setEnd(node, i + 1)
          const r = range.getBoundingClientRect()
          // 화면에서는 낱말 첫 글자를 대문자로 보인다 (text-transform: capitalize)
          const m = ctx.measureText(wordStart ? c.toUpperCase() : c)
          // 글자 칸의 위쪽 끝 + 글꼴 위 여백 = 기준선
          const b = glyphBox(r.left, r.top + (m.fontBoundingBoxAscent || r.height * 0.8), m)
          out.push({ left: b.left - origin.left, right: b.right - origin.left, top: b.top - origin.top, bottom: b.bottom - origin.top })
        }
      }
      return out
    }
    const remeasure = () => {
      glyphs = null
    }

    const write = () => {
      const r = rippleAt(t, amp, font)
      turb.setAttribute('baseFrequency', `${r.freqX.toFixed(5)} ${r.freqY.toFixed(5)}`)
      disp.setAttribute('scale', r.scale.toFixed(2))
    }

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016)
      last = now
      energy = calm(energy, dt, over ? undefined : CALM_AWAY)
      // 흔들림은 힘을 부드럽게 따라간다 (마우스 이벤트가 띄엄띄엄 와도 튀지 않게). 글자를 벗어나면 더 빨리 따라 줄어든다
      amp = approach(amp, energy, dt, over ? 8 : 18)
      // 세게 흔들릴수록 물결도 빨리 흐른다
      t += dt * (0.6 + amp * 1.4)
      if (settled(energy, amp)) {
        energy = 0
        amp = 0
        write()
        raf = 0
        return
      }
      write()
      raf = requestAnimationFrame(tick)
    }

    const onLeave = () => {
      over = false
      px = -1
      py = -1
    }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || !able.matches) return
      // 제목이 사라진 장면(스크롤 한 번 뒤부터)이거나 글자 위가 아니면 흔들지 않는다
      const shown = (parseFloat(stage.style.getPropertyValue('--l1')) || 0) >= 0.01
      if (shown && !glyphs) glyphs = measure()
      const o = title.getBoundingClientRect()
      if (!shown || !glyphs || !overText(e.clientX - o.left, e.clientY - o.top, glyphs)) {
        onLeave()
        return
      }
      over = true
      // 글자에 막 올라온 순간은 0부터 잰다 (밖에서 들어온 거리는 세지 않는다)
      const dist = px < 0 ? 0 : Math.hypot(e.clientX - px, e.clientY - py)
      px = e.clientX
      py = e.clientY
      energy = kick(energy, dist)
      if (!raf && energy > 0) {
        font = parseFloat(getComputedStyle(title).fontSize) || 180
        last = performance.now()
        raf = requestAnimationFrame(tick)
      }
    }

    section.addEventListener('pointermove', onMove, { passive: true })
    section.addEventListener('pointerleave', onLeave)
    window.addEventListener('resize', remeasure)
    document.fonts?.addEventListener('loadingdone', remeasure)
    return () => {
      cancelAnimationFrame(raf)
      section.removeEventListener('pointermove', onMove)
      section.removeEventListener('pointerleave', onLeave)
      window.removeEventListener('resize', remeasure)
      document.fonts?.removeEventListener('loadingdone', remeasure)
    }
  }, [sectionRef, stageRef, titleRef, turbRef, dispRef])
}
