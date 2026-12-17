'use client'

import { useEffect, useRef, type CSSProperties } from 'react'
import { progressOf, sceneAt, type Scene } from '@/lib/scene'

const VARS: Record<keyof Scene, string> = {
  surferX: '--sx',
  surferY: '--sy',
  surferRot: '--sr',
  surferOpacity: '--so',
  waveX: '--wx',
  waveOpacity: '--wo',
  line1: '--l1',
  line2: '--l2',
  shoreY: '--shore',
}

function toStyle(scene: Scene): CSSProperties {
  const style: Record<string, number> = {}
  for (const key of Object.keys(VARS) as (keyof Scene)[]) style[VARS[key]] = scene[key]
  return style as CSSProperties
}

export default function SeaScene() {
  const sectionRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const section = sectionRef.current
    const stage = stageRef.current
    if (!section || !stage) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0

    const apply = (scene: Scene) => {
      for (const key of Object.keys(VARS) as (keyof Scene)[]) {
        stage.style.setProperty(VARS[key], String(scene[key]))
      }
    }
    const update = () => {
      frame = 0
      if (still.matches) return apply(sceneAt(0))
      const top = section.getBoundingClientRect().top + window.scrollY
      apply(sceneAt(progressOf(top, section.offsetHeight, window.innerHeight, window.scrollY)))
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }

    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    still.addEventListener('change', schedule)
    return () => {
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      still.removeEventListener('change', schedule)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <section id="top" ref={sectionRef} className="sea-scene">
      <div ref={stageRef} className="stage" style={toStyle(sceneAt(0))}>
        <div className="sea-bg" aria-hidden="true" />
        <div className="wave" aria-hidden="true" />
        <div className="surfer" aria-hidden="true" />
        <div className="shore" aria-hidden="true" />
        <div className="wrap stage-text">
          <div className="line line1">
            <h1 className="hero-line">첫 문장 자리</h1>
            <p className="hero-sub">한 줄 소개 자리</p>
          </div>
          <p className="line line2 hero-line">둘째 문장 자리</p>
        </div>
        <p className="scroll-hint small" aria-hidden="true">아래로 스크롤 ↓</p>
      </div>
    </section>
  )
}
