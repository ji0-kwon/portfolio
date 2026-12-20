'use client'

import { useEffect } from 'react'
import { nextReveal, REVEAL_AT, type RevealState } from '@/lib/reveal'

// 갈라진 컨셉 그림 (라스트원, 2026-12-19 지영님 요청, 12-20 다시 모이게).
// 그림이 35% 보이면 조각이 바깥에서 가운데로 하나씩 모인다.
// 화면 밖으로 완전히 나가면 조각을 다시 흩어 두어, 돌아올 때마다 다시 모인다.
// 움직임은 CSS(.shatter.is-armed → .is-in)가 하고, 여기서는 언제 시작할지만 정한다.
export default function ShatterReveal() {
  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const figures = [...document.querySelectorAll<HTMLElement>('.shatter')]
    if (!figures.length || reducedMotion) return

    const states = new Map<Element, RevealState>(figures.map(el => [el, { armed: false, shown: false }]))

    const io = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const prev = states.get(entry.target)
        if (!prev) continue
        const next = nextReveal(prev, { visible: entry.isIntersecting, ratio: entry.intersectionRatio, reducedMotion })
        states.set(entry.target, next)
        entry.target.classList.toggle('is-armed', next.armed)
        entry.target.classList.toggle('is-in', next.shown)
      }
    }, { threshold: [0, REVEAL_AT] })

    for (const el of figures) io.observe(el)
    return () => io.disconnect()
  }, [])

  return null
}
