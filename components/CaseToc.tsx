'use client'

import { useEffect, useState } from 'react'
import type { CaseStep } from '@/lib/caseContent'
import { activeSection } from '@/lib/sections'

// 케이스 왼쪽 목차 (2026-12-19 Norrø 참고, 지영님 결정).
// PC(1280px 이상)에서 글 줄기 왼쪽 빈자리에 따라오고, 지금 읽는 구간 앞에 줄표가 생긴다.
// 지금 구간: 화면 위에서 40% 줄을 지난 구간 중 마지막 것 (페이지 끝에 닿으면 마지막 구간)
export default function CaseToc({ steps }: { steps: CaseStep[] }) {
  const [current, setCurrent] = useState(steps[0]?.id ?? '')

  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      const tops = steps.flatMap(s => {
        const el = document.getElementById(s.id)
        return el ? [{ id: s.id, top: el.getBoundingClientRect().top + window.scrollY }] : []
      })
      const root = document.documentElement
      const atBottom = window.innerHeight + window.scrollY >= root.scrollHeight - 2
      setCurrent(activeSection(tops, window.scrollY, window.innerHeight * 0.4, atBottom))
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      cancelAnimationFrame(frame)
    }
  }, [steps])

  return (
    <nav className="case-toc" aria-label="케이스 목차">
      <p className="case-toc-title small muted">목차</p>
      <ol>
        {steps.map(s => (
          <li key={s.id}>
            <a href={`#${s.id}`} aria-current={s.id === current ? 'true' : undefined}>
              <span className="case-num">{s.num}</span>
              {s.title}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  )
}
