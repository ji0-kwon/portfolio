'use client'

import { useEffect, type RefObject } from 'react'
import { createShore, type ShoreGl } from '@/lib/shoreGl'
import { shoreRippleRows } from '@/lib/shore'
import { isPhone, renderScale } from '@/lib/motion'

/** 일렁임이 시작될 때 0에서 이만큼에 걸쳐 커진다 (갑자기 물이 움직이지 않게) */
const FADE_IN_MS = 800

/**
 * 해변 그림의 물을 일렁이게 한다 (해변 장면, 그리고 About 위에 해변이 걸쳐 있을 때).
 * 화면에 보이는 물가 줄만 그린다. 위쪽 바다(바다 캔버스)가 함께 보여도 그린다.
 * 매 프레임 그린다: 그리는 면적이 물가 띠뿐이라 휴대폰도 바다(화면 전체, 1초 30번)보다 가볍다.
 * (프레임을 건너뛰면 바뀐 게 없는 프레임에서 브라우저가 화면 갱신을 늦춰 오히려 끊길 수 있다)
 * 물가가 화면 위로 지나가거나 다른 탭이면 멈추고, 스크롤·크기 변경이 다시 깨운다. 움직임 줄이기에서는 쓰지 않는다.
 * 앞 장면들(해변이 아직 화면 아래 밖)에서는 그리지 않고 해변이 올라오는지만 본다 (바다 루프가 스크롤 뒤에도 해변을 올리므로).
 */
export function useShoreRipple(
  sectionRef: RefObject<HTMLElement | null>,
  stageRef: RefObject<HTMLDivElement | null>,
  canvasRef: RefObject<HTMLCanvasElement | null>,
  imgRef: RefObject<HTMLImageElement | null>,
) {
  useEffect(() => {
    const section = sectionRef.current
    const stage = stageRef.current
    const canvas = canvasRef.current
    const img = imgRef.current
    if (!section || !stage || !canvas || !img) return

    const still = window.matchMedia('(prefers-reduced-motion: reduce)')
    const coarse = window.matchMedia('(pointer: coarse)')
    let gl: ShoreGl | null = null
    let lost = false
    let raf = 0
    let since = 0
    let drawn = false
    let top = 0
    let height = 0
    let vw = 1
    let vh = 1
    let scale = 1

    const measure = () => {
      top = section.getBoundingClientRect().top + window.scrollY
      height = section.offsetHeight
      vw = stage.clientWidth || 1
      vh = stage.clientHeight || 1
      const phone = isPhone(window.innerWidth, window.innerHeight, coarse.matches)
      scale = renderScale({ dpr: window.devicePixelRatio || 1, width: vw, phone })
      // 캔버스 크기를 바꾸면 그림이 지워진다 → 매 프레임 그리므로 다음 프레임에 다시 채워진다
      gl?.resize(Math.round(vw * scale), Math.round(vh * scale))
    }

    /** 해변 층이 내려가 있는 정도(%). 바다 루프(SeaScene)가 무대에 적어 둔 값, 아직 없으면 화면 아래 밖(100) */
    const shoreY = () => {
      const v = parseFloat(stage.style.getPropertyValue('--shore'))
      return Number.isFinite(v) ? v : 100
    }

    const rows = (y: number) => {
      if (!img.naturalWidth) return null
      const stageTop = Math.min(0, top + height - vh - window.scrollY)
      return shoreRippleRows(y, stageTop, vw, vh, img.naturalWidth, img.naturalHeight)
    }

    const rest = () => {
      if (drawn) gl?.clear()
      drawn = false
      since = 0
    }

    const tick = (now: number) => {
      raf = 0
      const y = shoreY()
      const r = rows(y)
      if (!r) {
        // 물가가 화면 밖: 원래 그림으로 둔다. 해변이 아직 아래에 있으면(앞 장면들) 올라오는지 계속 보고, 아니면 쉰다
        rest()
        if (y > 0) raf = requestAnimationFrame(tick)
        return
      }
      if (!gl && !lost) {
        gl = createShore(canvas)
        if (!gl) return
        measure()
        gl.setImage(img)
      }
      if (!gl) return
      if (!since) since = now
      const t = Math.min(1, (now - since) / FADE_IN_MS)
      gl.draw({ time: now / 1000, strength: t * t * (3 - 2 * t), rows: r, scale })
      drawn = true
      raf = requestAnimationFrame(tick)
    }

    const running = () => !still.matches && !document.hidden && !lost
    const wake = () => {
      if (running() && !raf) raf = requestAnimationFrame(tick)
    }
    const stop = () => {
      if (raf) cancelAnimationFrame(raf)
      raf = 0
      rest()
    }
    const sync = () => (running() ? wake() : stop())

    // 가로·세로 비율이 4/5를 넘나들면 <picture>가 다른 해변 그림을 불러온다 → 캔버스도 새 그림으로
    const onImage = () => {
      gl?.setImage(img)
      wake()
    }
    const onResize = () => {
      measure()
      wake()
    }
    const onLost = (e: Event) => {
      e.preventDefault()
      lost = true
      stop()
      gl?.dispose()
      gl = null
    }
    const onRestored = () => {
      lost = false
      wake()
    }

    measure()
    wake()
    img.addEventListener('load', onImage)
    window.addEventListener('resize', onResize)
    window.addEventListener('scroll', wake, { passive: true })
    canvas.addEventListener('webglcontextlost', onLost)
    canvas.addEventListener('webglcontextrestored', onRestored)
    document.addEventListener('visibilitychange', sync)
    still.addEventListener('change', sync)
    return () => {
      img.removeEventListener('load', onImage)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('scroll', wake)
      canvas.removeEventListener('webglcontextlost', onLost)
      canvas.removeEventListener('webglcontextrestored', onRestored)
      document.removeEventListener('visibilitychange', sync)
      still.removeEventListener('change', sync)
      stop()
      gl?.dispose()
      gl = null
    }
  }, [sectionRef, stageRef, canvasRef, imgRef])
}
