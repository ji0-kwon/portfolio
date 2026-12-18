'use client'

import { useEffect, useState } from 'react'
import { activeSection, headerTone, type HeaderTone } from '@/lib/sections'
import { seaEdge, shoreLightFrom, shoreSandFrom } from '@/lib/scene'

const LINKS = [
  { id: 'about', label: 'About' },
  { id: 'projects', label: 'Projects' },
  { id: 'contact', label: 'Contact' },
]
const IDS = ['top', ...LINKS.map(l => l.id)]

export default function Header() {
  const [active, setActive] = useState('top')
  const [tone, setTone] = useState<HeaderTone>('sea')

  useEffect(() => {
    let frame = 0
    const measure = () => {
      frame = 0
      const headerH = document.querySelector<HTMLElement>('.header')?.offsetHeight ?? 64
      const tops = IDS.flatMap(id => {
        const el = document.getElementById(id)
        if (!el) return []
        // 메뉴로 이동하면 scroll-margin-top만큼 위에서 멈춘다 (PC About은 위에 해변 그림이 걸치게). 그 자리부터 그 구간으로 본다
        const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0
        return [{ id, top: el.getBoundingClientRect().top + window.scrollY - margin }]
      })
      // 바다가 끝나는 곳: 장면 안에서 모래가 올라온 윗선 (장면 계산과 같은 식을 써서 한 박자 늦지 않게)
      const sea = document.getElementById('top')
      const edge = (from: number) =>
        sea ? seaEdge(sea.getBoundingClientRect().top + window.scrollY, sea.offsetHeight, window.innerHeight, window.scrollY, from) : 0
      const seaBottom = edge(shoreSandFrom)
      // 해변 그림의 밝은 물가: 메뉴에 바탕이 없으니 그 위에서는 글자를 바다색으로 (2026-12-18)
      const lightTop = edge(shoreLightFrom)
      const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2
      setActive(activeSection(tops, window.scrollY, headerH, atBottom))
      setTone(headerTone(window.scrollY, seaBottom, headerH, lightTop))
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure)
    }
    measure()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <header className={`header header-${tone}`}>
      <a className="logo" href="#top">portfolio</a>
      <nav aria-label="주요 메뉴">
        <ul className="menu">
          {LINKS.map(link => (
            <li key={link.id}>
              <a href={`#${link.id}`} aria-current={active === link.id ? 'true' : undefined}>
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  )
}
