'use client'

import { useEffect, useRef, type CSSProperties } from 'react'
import { progressOf, sceneAt, type Scene } from '@/lib/scene'
import { approach, coverage, descend, frameDue, isPhone, renderScale, waveFront } from '@/lib/motion'
import { createSea, type SeaGl } from '@/lib/seaGl'
import { emit, ringStrength, stepDrops, wakePower, type Drop } from '@/lib/wake'
import { seaShows, washFront, washOpacity } from '@/lib/foam'
import { drawWake, fitCanvas, makeDot, paintWash, WASH_HEIGHT } from '@/lib/sceneCanvas'
import { hero } from '@/lib/hero'
import { useSceneSteps } from './useSceneSteps'

/** 장면 값 → CSS 변수. 파도(wave)·카메라(camera)는 캔버스가 그리고, 거품 쓸림(wash)은 --wy·--wo로 따로 낸다 */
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

type Extra = { cover: number; bx: number; by: number; br: number; wash: number }

function varsOf(scene: Scene, extra: Extra): Record<string, string> {
  const out: Record<string, string> = {}
  for (const key of Object.keys(VARS) as (keyof Scene)[]) out[VARS[key]!] = String(scene[key])
  out['--cv'] = String(extra.cover)
  out['--bx'] = String(extra.bx)
  out['--by'] = String(extra.by)
  out['--br'] = String(extra.br)
  out['--wy'] = String(washFront(extra.wash) * 100)
  out['--wo'] = String(washOpacity(extra.wash))
  return out
}

const REST: Extra = { cover: 0, bx: 0, by: 0, br: 0, wash: 0 }

/** CSS의 서퍼 폭 clamp와 같은 계산 (물자국을 보드 꼬리에서 뿌리려고) */
const fluid = (vw: number, min: number, max: number) => Math.min(max, Math.max(min, min + ((max - min) * (vw - 390)) / 1050))

export default function SeaScene() {
  const sectionRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const seaImgRef = useRef<HTMLImageElement>(null)
  const glRef = useRef<HTMLCanvasElement>(null)
  const wakeRef = useRef<HTMLCanvasElement>(null)
  const foamRef = useRef<HTMLCanvasElement>(null)

  // 스크롤 한 번에 한 장면씩 (첫 화면 → 서서 타는 서퍼와 뜻 → 해변)
  useSceneSteps(sectionRef)

  useEffect(() => {
    const section = sectionRef.current
    const stage = stageRef.current
    const seaImg = seaImgRef.current
    const glCanvas = glRef.current
    const wakeCanvas = wakeRef.current
    const foamCanvas = foamRef.current
    if (!section || !stage || !seaImg || !glCanvas || !wakeCanvas || !foamCanvas) return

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
    // 해변에서 쓸려 내려가는 거품: 해변 그림의 거품 결 (파도 거품과 같은 조각)
    const washImg = new Image()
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
      fitCanvas(foamCanvas, vw, vh * WASH_HEIGHT, flat)
      paintWash(foamCanvas, washImg, vw, vh)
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
      const cover = coverage(scene.surferX / 100, scene.surferY / 100, front, aspect)
      apply(varsOf(scene, { cover, bx: stroke * 4, by: Math.sin(T * 1.5) * 4, br: stroke * 1.2, wash: scene.wash }))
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
      const sw = riding ? fluid(vw, 110, 230) : fluid(vw, 100, 210)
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
    const onWash = () => paintWash(foamCanvas, washImg, vw, vh)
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
    washImg.addEventListener('load', onWash)
    washImg.src = '/images/wave-foam.webp'
    window.addEventListener('resize', onResize)
    window.addEventListener('scroll', resume, { passive: true })
    glCanvas.addEventListener('webglcontextlost', onLost)
    glCanvas.addEventListener('webglcontextrestored', onRestored)
    document.addEventListener('visibilitychange', sync)
    still.addEventListener('change', sync)
    return () => {
      io.disconnect()
      seaImg.removeEventListener('load', onImage)
      washImg.removeEventListener('load', onWash)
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
        <img className="surfer surfer-paddle" src="/images/surfer-paddle.webp" alt="" width={900} height={501} />
        <img className="surfer surfer-ride" src="/images/surfer-ride.webp" alt="" width={900} height={681} />
        {/* 해변: 물결선 아래로 해변 그림, 물결선을 따라 거품. 함께 올라와 About의 모래로 이어진다 */}
        <div className="shore-move" aria-hidden="true">
          <div className="shore">
            <picture>
              <source media="(max-aspect-ratio: 4/5)" srcSet="/images/shore-phone.webp" />
              <img src="/images/shore.webp" alt="" fetchPriority="low" />
            </picture>
          </div>
          <canvas ref={foamRef} className="foam" />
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
