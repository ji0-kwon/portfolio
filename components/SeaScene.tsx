'use client'

import { useEffect, useRef, type CSSProperties } from 'react'
import { progressOf, sceneAt, type Scene } from '@/lib/scene'
import { approach, coverage, frameDue, isPhone, renderScale, waveFront } from '@/lib/motion'
import { createSea, type SeaGl } from '@/lib/seaGl'
import { hero } from '@/lib/hero'

/** 장면 값 → CSS 변수. 파도(wave)는 캔버스가 그려서 CSS 변수가 없다 */
const VARS: Partial<Record<keyof Scene, string>> = {
  surferX: '--sx',
  surferY: '--sy',
  surferRot: '--sr',
  surferScale: '--ss',
  paddle: '--pa',
  ride: '--ri',
  first: '--l1',
  keywords: '--kw',
  meanings: '--mn',
  shoreY: '--shore',
}

/** 움직임 줄이기: 첫 화면 하나에 이름·키워드와 뜻·소개를 함께 보인다 */
const STILL: Scene = { ...sceneAt(0), meanings: 1 }

/** 바다 그림의 object-position (globals.css의 .sea-bg img와 같게) */
const SEA_POS: [number, number] = [0.3, 0.5]

type Extra = { cover: number; bx: number; by: number; br: number }

function varsOf(scene: Scene, extra: Extra): Record<string, string> {
  const out: Record<string, string> = {}
  for (const key of Object.keys(VARS) as (keyof Scene)[]) out[VARS[key]!] = String(scene[key])
  out['--cv'] = String(extra.cover)
  out['--bx'] = String(extra.bx)
  out['--by'] = String(extra.by)
  out['--br'] = String(extra.br)
  return out
}

const REST: Extra = { cover: 0, bx: 0, by: 0, br: 0 }

export default function SeaScene() {
  const sectionRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const seaImgRef = useRef<HTMLImageElement>(null)
  const glRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const section = sectionRef.current
    const stage = stageRef.current
    const seaImg = seaImgRef.current
    const glCanvas = glRef.current
    if (!section || !stage || !seaImg || !glCanvas) return

    const still = window.matchMedia('(prefers-reduced-motion: reduce)')
    const coarse = window.matchMedia('(pointer: coarse)')
    let sea: SeaGl | null = null
    let raf = 0
    let visible = true
    let cur = 0
    let last = 0
    let lastDraw = 0
    let glOn = false
    // 휴대폰은 앱을 오가면 GPU가 캔버스를 뺏을 수 있다. 돌려받을 때까지 멈춘 바다 그림을 보인다
    let lost = false
    // 크기와 위치는 바뀔 때만 잰다 (매 프레임 재면 무거움)
    let top = 0
    let height = 0
    let vw = 1
    let vh = 1
    let phone = false
    let scale = 1

    const apply = (vars: Record<string, string>) => {
      for (const name in vars) stage.style.setProperty(name, vars[name])
    }

    const measure = () => {
      top = section.getBoundingClientRect().top + window.scrollY
      height = section.offsetHeight
      vw = stage.clientWidth || 1
      vh = stage.clientHeight || 1
      phone = isPhone(window.innerWidth, window.innerHeight, coarse.matches)
      scale = renderScale({ dpr: window.devicePixelRatio || 1, width: vw, phone })
      sea?.resize(Math.round(vw * scale), Math.round(vh * scale))
    }

    const goal = () => progressOf(top, height, window.innerHeight, window.scrollY)

    const tick = (now: number) => {
      raf = 0
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016)
      last = now
      const target = goal()
      cur = approach(cur, target, dt)
      if (Math.abs(target - cur) < 1e-4) cur = target
      const busy = cur !== target

      const scene = sceneAt(cur)
      const aspect = vw / vh
      const front = waveFront(scene.wave, aspect)
      const T = now / 1000
      const stroke = Math.sin(T * 2.6)
      apply(
        varsOf(scene, {
          cover: coverage(scene.surferX / 100, scene.surferY / 100, front, aspect),
          bx: stroke * 4,
          by: Math.sin(T * 1.5) * 4,
          br: stroke * 1.2,
        }),
      )

      // 해변이 화면을 다 덮으면 바다는 안 보이니 그리지 않는다
      if (sea && sea.hasImage() && scene.shoreY > 1 && frameDue(now, lastDraw, busy, phone)) {
        sea.draw({
          time: T,
          front,
          zoom: 1.04 + cur * 0.06,
          pos: SEA_POS,
          drift: [Math.sin(T * 0.25) * 6 * scale, Math.cos(T * 0.2) * 5 * scale],
        })
        lastDraw = now
        if (!glOn) {
          glOn = true
          stage.classList.add('gl-on')
        }
      }
      if (running()) raf = requestAnimationFrame(tick)
    }

    const running = () => visible && !document.hidden && !still.matches
    const stopGl = () => {
      sea?.dispose()
      sea = null
      glOn = false
      stage.classList.remove('gl-on')
    }
    const sync = () => {
      if (still.matches) {
        if (raf) cancelAnimationFrame(raf)
        raf = 0
        stopGl()
        apply(varsOf(STILL, REST))
        return
      }
      if (!sea && !lost) {
        sea = createSea(glCanvas)
        measure()
        if (sea && seaImg.complete) sea.setImage(seaImg)
      }
      if (running() && !raf) {
        last = performance.now()
        raf = requestAnimationFrame(tick)
      }
    }

    // 가로·세로 비율이 4/5를 넘나들면 <picture>가 다른 그림을 불러온다 → 캔버스도 새 그림으로
    const onImage = () => sea?.setImage(seaImg)
    const onResize = () => measure()
    const onLost = (e: Event) => {
      e.preventDefault()
      lost = true
      stopGl()
    }
    const onRestored = () => {
      lost = false
      sync()
    }
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      sync()
    })

    measure()
    cur = goal()
    sync()
    io.observe(section)
    seaImg.addEventListener('load', onImage)
    window.addEventListener('resize', onResize)
    glCanvas.addEventListener('webglcontextlost', onLost)
    glCanvas.addEventListener('webglcontextrestored', onRestored)
    document.addEventListener('visibilitychange', sync)
    still.addEventListener('change', sync)
    return () => {
      io.disconnect()
      seaImg.removeEventListener('load', onImage)
      window.removeEventListener('resize', onResize)
      glCanvas.removeEventListener('webglcontextlost', onLost)
      glCanvas.removeEventListener('webglcontextrestored', onRestored)
      document.removeEventListener('visibilitychange', sync)
      still.removeEventListener('change', sync)
      if (raf) cancelAnimationFrame(raf)
      stopGl()
    }
  }, [])

  return (
    <section id="top" ref={sectionRef} className="sea-scene">
      <div ref={stageRef} className="stage" style={varsOf(sceneAt(0), REST) as CSSProperties}>
        {/* 지영님이 AI로 만든 수채화 바다. 세로 화면에는 세로로 자른 그림을 쓴다. 캔버스가 그리기 전과 WebGL이 없을 때 보인다 */}
        <div className="sea-bg" aria-hidden="true">
          <picture>
            <source media="(max-aspect-ratio: 4/5)" srcSet="/images/sea-phone.webp" />
            <img ref={seaImgRef} src="/images/sea.webp" alt="" fetchPriority="high" />
          </picture>
        </div>
        {/* 일렁이는 바다와 덮치는 파도 */}
        <canvas ref={glRef} className="sea-gl" aria-hidden="true" />
        <img className="surfer surfer-paddle" src="/images/surfer-paddle.webp" alt="" width={900} height={501} />
        <img className="surfer surfer-ride" src="/images/surfer-ride.webp" alt="" width={900} height={681} />
        {/* 해변: 위는 물, 아래는 모래. 장면 끝에 올라와 About의 모래로 이어진다 */}
        <div className="shore" aria-hidden="true">
          <picture>
            <source media="(max-aspect-ratio: 4/5)" srcSet="/images/shore-phone.webp" />
            <img src="/images/shore.webp" alt="" fetchPriority="low" />
          </picture>
        </div>
        <div className="wrap stage-text">
          <p className="hero-name">{hero.name}</p>
          {/* 첫 문구와 두 번째 문구가 같은 자리: 키워드 옆에 뜻이 붙는다 */}
          <h1 className="hero-keywords">
            {hero.keywords.map((word, i) => (
              <span key={word} className="kw-row">
                <span className="display kw">{word}</span>{' '}
                <span className="kw-meaning">{hero.meanings[i]}</span>{' '}
              </span>
            ))}
          </h1>
          <p className="hero-sub">{hero.intro}</p>
        </div>
        <p className="scroll-hint small" aria-hidden="true">아래로 스크롤 ↓</p>
      </div>
    </section>
  )
}
