'use client'

import { useEffect, useRef, type CSSProperties } from 'react'
import { progressOf, sceneAt, type Scene } from '@/lib/scene'
import { approach, coverage, descend, frameDue, isPhone, renderScale, rideSway, waveFront } from '@/lib/motion'
import { createSea, type SeaGl } from '@/lib/seaGl'
import { emit, ringStrength, stepDrops, wakePower, type Drop } from '@/lib/wake'
import { seaShows } from '@/lib/foam'
import { drawWake, fitCanvas, makeDot } from '@/lib/sceneCanvas'
import { hero } from '@/lib/hero'
import { useSceneSteps } from './useSceneSteps'
import { useShoreRipple } from './useShoreRipple'
import { useTitleRipple } from './useTitleRipple'

/** 장면 값 → CSS 변수. 파도(wave)·카메라(camera)는 캔버스가 그려서 CSS 변수가 없다 */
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

/** 움직임 줄이기: 첫 화면(큰 제목과 이름) 하나로 멈춘다. 두 번째 화면 글은 같은 자리라 함께 보이면 겹친다 */
const STILL: Scene = sceneAt(0)

/** 장면 밖의 값: 파도에 덮인 정도, 엎드린 서퍼 출렁임(b*), 서서 타는 서퍼 움직임(r*) */
type Extra = { cover: number; bx: number; by: number; br: number; rx: number; ry: number; rr: number }

function varsOf(scene: Scene, extra: Extra): Record<string, string> {
  const out: Record<string, string> = {}
  for (const key of Object.keys(VARS) as (keyof Scene)[]) out[VARS[key]!] = String(scene[key])
  out['--cv'] = String(extra.cover)
  out['--bx'] = String(extra.bx)
  out['--by'] = String(extra.by)
  out['--br'] = String(extra.br)
  out['--rx'] = String(extra.rx)
  out['--ry'] = String(extra.ry)
  out['--rr'] = String(extra.rr)
  return out
}

const REST: Extra = { cover: 0, bx: 0, by: 0, br: 0, rx: 0, ry: 0, rr: 0 }

/** CSS의 서퍼 폭 clamp와 같은 계산 (물자국을 보드 꼬리에서 뿌리려고) */
const fluid = (vw: number, min: number, max: number) => Math.min(max, Math.max(min, min + ((max - min) * (vw - 390)) / 1050))

export default function SeaScene() {
  const sectionRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const seaImgRef = useRef<HTMLImageElement>(null)
  const glRef = useRef<HTMLCanvasElement>(null)
  const wakeRef = useRef<HTMLCanvasElement>(null)
  const shoreGlRef = useRef<HTMLCanvasElement>(null)
  const shoreImgRef = useRef<HTMLImageElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const turbRef = useRef<SVGFETurbulenceElement>(null)
  const dispRef = useRef<SVGFEDisplacementMapElement>(null)

  // 스크롤 한 번에 한 장면씩 (첫 화면 → 서서 타는 서퍼와 뜻 → 해변)
  useSceneSteps(sectionRef)
  // About 위에 걸친 해변 그림의 물가도 일렁이게 (바다 캔버스가 쉴 때만, 보이는 물가 줄만)
  useShoreRipple(sectionRef, stageRef, shoreGlRef, shoreImgRef)
  // 마우스가 첫 화면 큰 제목의 글자 위에서 움직이면 제목이 물결처럼 일렁인다 (PC만)
  useTitleRipple(sectionRef, stageRef, titleRef, turbRef, dispRef)

  useEffect(() => {
    const section = sectionRef.current
    const stage = stageRef.current
    const seaImg = seaImgRef.current
    const glCanvas = glRef.current
    const wakeCanvas = wakeRef.current
    if (!section || !stage || !seaImg || !glCanvas || !wakeCanvas) return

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
    // 물자국: 스크롤로 서퍼가 움직일 때만 생긴다
    const dot = makeDot()
    let drops: Drop[] = []
    let power = 0
    let carry = 0
    let prevX = -1
    let prevY = -1
    let wakeDirty = false
    // 캔버스 크기를 바꾸면 WebGL 그림이 지워진다(검은 화면) → 다음 프레임에 꼭 다시 그린다
    let redraw = false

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
      redraw = true
      const flat = phone ? 1 : Math.min(window.devicePixelRatio || 1, 2)
      fitCanvas(wakeCanvas, vw, vh, flat)
    }

    const goal = () => progressOf(top, height, window.innerHeight, window.scrollY)

    const tick = (now: number) => {
      raf = 0
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016)
      last = now
      const target = goal()
      // 장면이 스크롤을 따라가는 빠르기. 스크롤 자체가 이미 부드럽게 움직이므로 빨리 붙게 한다 (12-21: 반응이 늦다는 지영님 의견)
      cur = approach(cur, target, dt, 9)
      if (Math.abs(target - cur) < 1e-4) cur = target
      const busy = cur !== target

      const scene = sceneAt(cur)
      const aspect = vw / vh
      const front = waveFront(scene.wave, aspect)
      const T = now / 1000
      const stroke = Math.sin(T * 2.6)
      const cover = coverage(scene.surferX / 100, scene.surferY / 100, front, aspect)
      // 서서 타는 서퍼의 움직임은 1440 화면 서퍼(232px) 기준이라 지금 서퍼 크기에 맞춰 줄인다
      const sway = rideSway(T)
      const k = (fluid(vw, 112, 232) / 232) * scene.surferScale
      apply(varsOf(scene, { cover, bx: stroke * 4, by: Math.sin(T * 1.5) * 4, br: stroke * 1.2, rx: sway.x * k, ry: sway.y * k, rr: sway.rot }))
      const due = frameDue(now, lastDraw, busy, phone)

      // 물자국: 출렁임은 빼고 스크롤로 움직인 속도만 본다 (가만히 있으면 생기지 않는다)
      const paddleOn = scene.paddle * (1 - cover)
      const x = (scene.surferX / 100) * vw
      const y = (scene.surferY / 100) * vh
      const speed = prevX < 0 ? 0 : Math.hypot(x - prevX, y - prevY) / dt
      prevX = x
      prevY = y
      power = wakePower(power, speed, vw, dt)
      const riding = scene.ride > 0.3
      // 서퍼 폭(물결 고리 크기·꼬리 위치 기준). 서퍼가 줄어든 만큼(--ss) 함께 줄인다
      const sw = (riding ? fluid(vw, 110, 230) : fluid(vw, 100, 210)) * scene.surferScale
      if ((paddleOn > 0.3 || riding) && cur < 0.78) {
        const r = emit(carry, power, dt)
        carry = r.carry
        // 보드 꼬리: 엎드린 서퍼는 오른쪽 아래, 서서 타는 서퍼는 왼쪽 위
        const tx = x + (riding ? -0.38 : 0.4) * sw
        const ty = y + (riding ? -0.08 : 0.16) * sw
        for (let i = 0; i < r.count; i++) {
          for (const side of [-1, 1]) {
            drops.push({
              x: tx + (Math.random() - 0.5) * 8,
              y: ty + side * sw * 0.035 + (Math.random() - 0.5) * 6,
              vx: vw * 0.035 + (Math.random() - 0.5) * 14,
              vy: vh * 0.02 + side * sw * 0.09 + (Math.random() - 0.5) * 10,
              age: 0,
              life: 1.1 + Math.random() * 0.9,
              size: 3 + Math.random() * 7,
            })
          }
        }
      }
      drops = stepDrops(drops, dt, phone ? 120 : 300)
      const ring = { x: x + stroke * 4, y: y + sw * 0.03, size: sw, strength: ringStrength(power, 1 - paddleOn), time: T }
      if (drops.length || ring.strength > 0.05) {
        if (due) {
          drawWake(wakeCanvas, vw, vh, drops, ring, dot)
          wakeDirty = true
        }
      } else if (wakeDirty) {
        wakeCanvas.getContext('2d')?.clearRect(0, 0, vw, vh)
        wakeDirty = false
      }

      // 해변이 다 올라와도 해변 층 위쪽은 옅어 바다가 비친다. 무대가 위로 밀려나 그 부분까지 화면 밖일 때만 그리지 않는다
      const stageTop = Math.min(0, top + height - vh - window.scrollY)
      const showSea = seaShows(scene.shoreY, stageTop, vh)
      // 해변으로 내려가는 카메라: 바다가 점점 가까워지고 그림 아래쪽(해변 쪽)을 본다
      const view = descend(scene.camera)
      if (sea && sea.hasImage() && showSea && (due || redraw)) {
        sea.draw({
          time: T,
          front,
          zoom: 1.04 + cur * 0.06 + view.zoom,
          pos: view.pos,
          drift: [Math.sin(T * 0.25) * 6 * scale, Math.cos(T * 0.2) * 5 * scale],
        })
        lastDraw = now
        redraw = false
        if (!glOn) {
          glOn = true
          stage.classList.add('gl-on')
        }
      }
      // 바다가 화면 밖이고 움직임도 멈췄으면 루프를 쉰다 (About 위쪽에 장면이 조금 걸쳐 있어도). 스크롤·크기 변경이면 다시 돈다
      const settled = !busy && !showSea && drops.length === 0
      if (running() && !settled) raf = requestAnimationFrame(tick)
    }

    const running = () => visible && !document.hidden && !still.matches
    const resume = () => {
      if (running() && !raf) {
        last = performance.now()
        raf = requestAnimationFrame(tick)
      }
    }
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
      resume()
    }

    // 가로·세로 비율이 4/5를 넘나들면 <picture>가 다른 그림을 불러온다 → 캔버스도 새 그림으로
    const onImage = () => sea?.setImage(seaImg)
    // 휴대폰은 주소창이 접히고 펴질 때도 크기 변경이 온다. 루프가 쉬는 중이어도 다시 돌려 지워진 바다를 그린다
    const onResize = () => {
      measure()
      resume()
    }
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
    window.addEventListener('scroll', resume, { passive: true })
    glCanvas.addEventListener('webglcontextlost', onLost)
    glCanvas.addEventListener('webglcontextrestored', onRestored)
    document.addEventListener('visibilitychange', sync)
    still.addEventListener('change', sync)
    return () => {
      io.disconnect()
      seaImg.removeEventListener('load', onImage)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('scroll', resume)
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
        {/* 서퍼 뒤 물자국과 쉬는 동안의 물결 고리 */}
        <canvas ref={wakeRef} className="wake" aria-hidden="true" />
        <img className="surfer surfer-paddle" src="/images/surfer-paddle.webp" alt="" width={900} height={539} />
        <img className="surfer surfer-ride" src="/images/surfer-ride.webp" alt="" width={900} height={891} />
        {/* 해변: 위쪽은 바다에 옅게 섞이고, 올라와 About의 모래로 이어진다 */}
        <div className="shore-move" aria-hidden="true">
          <div className="shore">
            <picture>
              <source media="(max-aspect-ratio: 4/5)" srcSet="/images/shore-phone.webp" />
              <img ref={shoreImgRef} src="/images/shore.webp" alt="" fetchPriority="low" />
            </picture>
            {/* 해변 그림의 물만 일렁이게 다시 그린다. 그리지 않는 줄은 투명이라 위 그림이 그대로 보인다 */}
            <canvas ref={shoreGlRef} className="shore-gl" />
          </div>
        </div>
        {/* 큰 제목을 일렁이게 하는 물결 필터. 마우스가 움직일 때 useTitleRipple이 값을 바꾼다 */}
        <svg className="ripple-defs" width={0} height={0} aria-hidden="true" focusable="false">
          <filter id="hero-ripple" x="-5%" y="-10%" width="110%" height="120%" colorInterpolationFilters="sRGB">
            <feTurbulence ref={turbRef} type="fractalNoise" baseFrequency="0.004 0.03" numOctaves={2} seed={4} result="noise" />
            <feDisplacementMap ref={dispRef} in="SourceGraphic" in2="noise" scale={0} xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </svg>
        {/* 첫 화면 글과 두 번째 화면 글은 같은 자리에 겹쳐 두고, 스크롤에 따라 하나씩 보인다 */}
        <div className="wrap stage-text">
          <div className="hero-first">
            <h1 ref={titleRef} className="hero-title">
              {hero.title.map((line) => (
                <span key={line} className="hero-title-line">
                  {line.split(hero.titleItalic).map((part, i) => (
                    <span key={i}>
                      {i > 0 && <em>{hero.titleItalic}</em>}
                      {part}
                    </span>
                  ))}{' '}
                </span>
              ))}
            </h1>
            <p className="hero-name">{hero.name}</p>
          </div>
          <div className="hero-second">
            {/* 키워드 옆에 뜻이 붙는다 */}
            <p className="hero-keywords">
              {hero.keywords.map((word, i) => (
                <span key={word} className="kw-row">
                  <span className="display kw">{word}</span>{' '}
                  <span className="kw-meaning">{hero.meanings[i]}</span>{' '}
                </span>
              ))}
            </p>
          </div>
        </div>
        <p className="scroll-hint small" aria-hidden="true">아래로 스크롤 ↓</p>
      </div>
    </section>
  )
}
