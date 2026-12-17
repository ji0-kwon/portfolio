'use client'

import { useEffect, useState } from 'react'
import { activeSection, headerTone } from '@/lib/sections'

const LINKS = [
  { id: 'about', label: 'About' },
  { id: 'projects', label: 'Projects' },
  { id: 'contact', label: 'Contact' },
]
const IDS = ['top', ...LINKS.map(l => l.id)]

export default function Header() {
  const [active, setActive] = useState('top')
  const [tone, setTone] = useState<'sea' | 'sand'>('sea')

  useEffect(() => {
    let frame = 0
    const measure = () => {
      frame = 0
      const headerH = document.querySelector<HTMLElement>('.header')?.offsetHeight ?? 64
      const tops = IDS.flatMap(id => {
        const el = document.getElementById(id)
        return el ? [{ id, top: el.getBoundingClientRect().top + window.scrollY }] : []
      })
      // 바다가 끝나는 곳: 바다 구간의 끝, 또는 그보다 먼저 올라온 모래(해변)의 윗선
      const sea = document.getElementById('top')
      const shore = document.querySelector<HTMLElement>('.shore')
      const seaBottom = Math.min(
        sea ? sea.getBoundingClientRect().bottom + window.scrollY : 0,
        shore ? shore.getBoundingClientRect().top + window.scrollY : Infinity,
      )
      setActive(activeSection(tops, window.scrollY, headerH))
      setTone(headerTone(window.scrollY, seaBottom, headerH))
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
