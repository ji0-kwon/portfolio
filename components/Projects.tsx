'use client'

import Link from 'next/link'
import { useEffect, useRef, type FocusEvent } from 'react'
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from 'framer-motion'
import CaseMedia from '@/components/CaseMedia'
import { projects, type Project } from '@/lib/projects'
import { focusScrollX, segmentFill, snapPoints } from '@/lib/hscroll'
import { isHeld, pickSnap, projectScroll, springAt, velocityFrom, type Sample } from '@/lib/carousel'

// Projects 가로 스크롤 (2026-12-22 지영님 요청)
// - PC: 구간이 화면에 고정된 채로, 세로로 내리는 만큼 카드 줄이 왼쪽으로 간다. 끝 카드까지 다 보이면 아래로 이어진다.
// - 휴대폰(768px 이하): 고정하지 않고, 손가락으로 옆으로 넘기는 일반 가로 스크롤 (CSS가 맡는다)
// - 오른쪽 아래 진행 바: 카드 수만큼 칸을 나눠 왼쪽 칸부터 채운다
// - 마우스로 끌어도 넘어간다 (2026-12-22 지영님 요청). 놓으면 던진 빠르기를 이어받아 가까운 카드 자리에 멈춘다
const MOBILE = '(max-width: 768px)'

/** 카드마다 카드 줄 처음에서 얼마나 떨어져 있는지(px) */
const cardLefts = (track: HTMLElement) => {
  const items = [...track.children] as HTMLElement[]
  const first = items[0]?.offsetLeft ?? 0
  return items.map(li => li.offsetLeft - first)
}

function CardBody({ project }: { project: Project }) {
  return (
    <>
      {/* 마우스를 올리면 그림만 살짝 커진다. 그림 칸 밖으로는 넘치지 않는다 */}
      <div className="card-thumb">
        {project.thumb ? (
          // 화면 한 장을 키워 가운데에 두고 위쪽 절반만 보여 준다 (Steply, 2026-12-22 지영님 요청)
          <div className="media media-zoom" role="img" aria-label={project.thumb.alt}>
            <img src={project.thumb.src} alt="" loading="lazy" />
          </div>
        ) : (
          <CaseMedia project={project} />
        )}
      </div>
      <div className="card-body">
        <div className="card-head">
          <h3 className="card-title">{project.title}</h3>
          {project.label && <p className="card-label small">{project.label}</p>}
        </div>
        <p className="card-summary muted">{project.summary}</p>
      </div>
    </>
  )
}

function Segment({ progress, index, count }: { progress: MotionValue<number>; index: number; count: number }) {
  const fill = useTransform(progress, p => segmentFill(p, index, count))
  return (
    <span className="projects-seg">
      <motion.span className="projects-seg-fill" style={{ scaleX: fill }} />
    </span>
  )
}

export default function Projects() {
  const sectionRef = useRef<HTMLElement>(null)
  const viewRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLUListElement>(null)
  const reduceMotion = useReducedMotion()

  // 카드 줄이 움직일 수 있는 거리(px)와 고정 여부. 렌더를 다시 하지 않게 움직임 값으로 둔다
  const distance = useMotionValue(0)
  const pinned = useMotionValue(0)

  useEffect(() => {
    const section = sectionRef.current
    const view = viewRef.current
    const track = trackRef.current
    if (!section || !view || !track) return
    const mq = window.matchMedia(MOBILE)
    const measure = () => {
      const d = Math.max(0, track.scrollWidth - view.clientWidth)
      const pin = !mq.matches && d > 0
      distance.set(d)
      pinned.set(pin ? 1 : 0)
      // 고정된 동안 세로로 내릴 길이 = 카드 줄이 움직일 거리. 화면 한 장 + 그 거리만큼 구간을 늘린다
      section.style.height = pin ? `calc(100vh + ${d}px)` : ''
      section.classList.toggle('is-pinned', pin)
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(view)
    ro.observe(track)
    mq.addEventListener('change', measure)
    return () => {
      ro.disconnect()
      mq.removeEventListener('change', measure)
    }
  }, [distance, pinned])

  // PC: 구간 위끝이 화면 위에 닿을 때 0, 구간 아래끝이 화면 아래에 닿을 때 1
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start start', 'end end'] })
  // 휴대폰: 카드 줄을 옆으로 넘긴 정도
  const { scrollXProgress } = useScroll({ container: trackRef })
  // 부드럽게 따라오게 살짝 늦춘다. 움직임 줄이기를 켠 사람에게는 스크롤 그대로
  const smooth = useSpring(scrollYProgress, { stiffness: 260, damping: 40, mass: 0.3 })
  const yProgress = reduceMotion ? scrollYProgress : smooth
  const x = useTransform([yProgress, distance, pinned], ([p, d, pin]: number[]) => (pin ? -p * d : 0))
  const progress = useTransform([yProgress, scrollXProgress, pinned], ([py, px, pin]: number[]) => (pin ? py : px))

  // 마우스로 끌어서 넘기기. 손가락(터치)은 브라우저 기본 스크롤에 맡긴다
  // PC 고정 상태: 끈 만큼 페이지를 세로로 움직인다(그러면 카드 줄이 옆으로 간다). 휴대폰 폭: 카드 줄을 직접 옆으로 민다
  useEffect(() => {
    const section = sectionRef.current
    const track = trackRef.current
    if (!section || !track) return
    let drag: { startX: number; startPos: number; samples: Sample[]; moved: boolean } | null = null
    let raf = 0
    let justDragged = false

    const isPinned = () => pinned.get() === 1
    const sectionTop = () => section.getBoundingClientRect().top + window.scrollY
    const maxPos = () => (isPinned() ? distance.get() : track.scrollWidth - track.clientWidth)
    const getPos = () => (isPinned() ? window.scrollY - sectionTop() : track.scrollLeft)
    const setPos = (p: number) => {
      const v = Math.min(Math.max(p, 0), maxPos())
      // 페이지의 부드러운 스크롤(html scroll-behavior: smooth)을 타면 손을 늦게 따라오므로 바로 옮긴다
      if (isPinned()) window.scrollTo({ top: sectionTop() + v, behavior: 'instant' })
      else track.scrollTo({ left: v, behavior: 'instant' })
    }
    const finish = () => {
      cancelAnimationFrame(raf)
      raf = 0
      track.classList.remove('is-dragging')
    }
    // 던진 빠르기(px/초)를 이어받아, 튕기지 않는 스프링으로 멈출 자리까지 간다
    const settle = (from: number, to: number, velocity: number) => {
      if (reduceMotion) {
        setPos(to)
        finish()
        return
      }
      const t0 = performance.now()
      const step = (now: number) => {
        const t = (now - t0) / 1000
        const p = springAt(t, from, to, velocity)
        if (t > 1.5 || (t > 0.05 && Math.abs(p - to) < 0.5)) {
          setPos(to)
          finish()
          return
        }
        setPos(p)
        raf = requestAnimationFrame(step)
      }
      raf = requestAnimationFrame(step)
    }

    const onDown = (e: PointerEvent) => {
      if (!isHeld(e)) return
      finish()
      drag = { startX: e.clientX, startPos: getPos(), samples: [{ x: e.clientX, t: e.timeStamp }], moved: false }
      window.addEventListener('pointermove', onMove)
      window.addEventListener('pointerup', onUp)
      window.addEventListener('pointercancel', onUp)
    }
    const onMove = (e: PointerEvent) => {
      if (!drag) return
      if (!isHeld(e)) return onUp(e)
      const dx = e.clientX - drag.startX
      // 4px 안쪽 떨림은 누르기로 본다
      if (!drag.moved && Math.abs(dx) < 4) return
      if (!drag.moved) {
        drag.moved = true
        track.classList.add('is-dragging')
        // 끌기 시작 전에 살짝 잡힌 글자 선택을 지운다
        window.getSelection()?.removeAllRanges()
      }
      setPos(drag.startPos - dx)
      drag.samples.push({ x: e.clientX, t: e.timeStamp })
      if (drag.samples.length > 20) drag.samples.shift()
    }
    const onUp = (e?: PointerEvent) => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      const d = drag
      drag = null
      if (!d?.moved) return
      // 멈췄다가 놓으면 빠르기 0: 놓는 순간도 기록해서 마지막 100ms에 움직임이 없으면 던지지 않는다
      if (e) d.samples.push({ x: d.samples[d.samples.length - 1].x, t: e.timeStamp })
      // 끌고 난 뒤 손을 떼면서 생기는 클릭으로 카드가 열리지 않게
      justDragged = true
      setTimeout(() => (justDragged = false), 0)
      const velocity = -velocityFrom(d.samples)
      const from = getPos()
      const points = snapPoints(cardLefts(track), maxPos())
      const to = pickSnap(points, from + projectScroll(velocity))
      settle(from, to, velocity)
    }
    const onClick = (e: MouseEvent) => {
      if (!justDragged) return
      e.preventDefault()
      e.stopPropagation()
      justDragged = false
    }
    const noNativeDrag = (e: DragEvent) => e.preventDefault()
    // 휠·터치·키보드로 다시 움직이면 멈추던 움직임을 놓아 준다
    const interrupt = () => {
      if (raf) finish()
    }

    track.addEventListener('pointerdown', onDown)
    track.addEventListener('click', onClick, true)
    track.addEventListener('dragstart', noNativeDrag)
    window.addEventListener('wheel', interrupt, { passive: true })
    window.addEventListener('touchstart', interrupt, { passive: true })
    window.addEventListener('keydown', interrupt)
    return () => {
      finish()
      onUp()
      track.removeEventListener('pointerdown', onDown)
      track.removeEventListener('click', onClick, true)
      track.removeEventListener('dragstart', noNativeDrag)
      window.removeEventListener('wheel', interrupt)
      window.removeEventListener('touchstart', interrupt)
      window.removeEventListener('keydown', interrupt)
    }
  }, [distance, pinned, reduceMotion])

  // 키보드로 카드를 고르면 그 카드가 다 보이는 곳까지 페이지를 내려 준다 (PC 고정 상태에서만)
  const onFocus = (e: FocusEvent<HTMLUListElement>) => {
    const section = sectionRef.current
    const view = viewRef.current
    const track = trackRef.current
    const li = (e.target as HTMLElement).closest('li')
    if (!pinned.get() || !section || !view || !track || !li) return
    const left = cardLefts(track)[[...track.children].indexOf(li)] ?? 0
    const target = focusScrollX(left, li.offsetWidth, -x.get(), view.clientWidth, distance.get())
    if (Math.abs(target + x.get()) < 1) return
    const top = section.getBoundingClientRect().top + window.scrollY + target
    requestAnimationFrame(() => window.scrollTo({ top, behavior: reduceMotion ? 'auto' : 'smooth' }))
  }

  return (
    <section id="projects" ref={sectionRef} className="beach projects" aria-labelledby="projects-title">
      <div className="projects-sticky">
        <div className="wrap">
          <h2 id="projects-title" className="display section-title">Projects</h2>
          <div className="projects-view" ref={viewRef}>
            <motion.ul className="cards" ref={trackRef} style={{ x }} onFocus={onFocus}>
              {projects.map(project => (
                <li key={project.slug}>
                  {project.ready ? (
                    <Link className="card" href={`/projects/${project.slug}`}>
                      <CardBody project={project} />
                    </Link>
                  ) : (
                    <div className="card">
                      <CardBody project={project} />
                    </div>
                  )}
                </li>
              ))}
            </motion.ul>
          </div>
          <div className="projects-progress" aria-hidden="true">
            {projects.map((p, i) => (
              <Segment key={p.slug} progress={progress} index={i} count={projects.length} />
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
