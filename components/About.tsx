'use client'

import { useEffect, useRef } from 'react'

/** 사진은 세로(3:4)이고, PC에서는 높이를 오른쪽 글 높이에 맞춘다 (글 높이를 재서 --about-h로 넘김) */
export default function About() {
  const wrap = useRef<HTMLDivElement>(null)
  const text = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const box = wrap.current
    const el = text.current
    if (!box || !el) return
    let frame = 0
    // 사진 폭이 바뀌면 글 줄바꿈도 바뀌므로, 다음 프레임에 다시 재서 맞춘다
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        box.style.setProperty('--about-h', `${Math.round(el.getBoundingClientRect().height)}px`)
      })
    })
    ro.observe(el)
    return () => {
      cancelAnimationFrame(frame)
      ro.disconnect()
    }
  }, [])

  return (
    <section id="about" className="beach" aria-labelledby="about-name">
      <div ref={wrap} className="wrap about">
        <img className="about-photo" src="/images/profile.webp" alt="권지영 프로필 사진" width={480} height={640} />
        <div ref={text}>
          <h2 id="about-name" className="about-name">권지영 · Product Designer</h2>
          <p className="about-text muted">
            사용자의 행동을 관찰해 진짜 문제를 정의하는 프로덕트 디자이너, 권지영입니다.
          </p>
          <p className="about-text muted">
            AI의 흐름에 휩쓸리지 않고 저만의 기준을 세워 업무에 효율적으로 활용합니다. 떠올린 아이디어는 말로 끝내지 않고, 실제로 작동하는 서비스까지 구현해 냅니다.
          </p>
        </div>
      </div>
    </section>
  )
}
