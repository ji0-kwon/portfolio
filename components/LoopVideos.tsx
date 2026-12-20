'use client'

import { useEffect } from 'react'
import { shouldPlayLoop } from '@/lib/reveal'

// 결과 장면 영상 (라스트원, 2026-12-20 지영님 요청).
// 장면만 잘라 둔 5초 이내 영상을 소리 없이 반복한다.
// 화면에 보일 때만 재생하고, 움직임 줄이기를 켠 사람에게는 첫 화면(그림과 같은 장면)에 멈춰 둔다.
export default function LoopVideos() {
  useEffect(() => {
    const videos = [...document.querySelectorAll<HTMLVideoElement>('.shots video[loop]')]
    if (!videos.length) return
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const set = (v: HTMLVideoElement, visible: boolean) => {
      if (shouldPlayLoop({ visible, reducedMotion })) v.play().catch(() => {})
      else v.pause()
    }

    if (reducedMotion) {
      for (const v of videos) { v.removeAttribute('autoplay'); v.pause(); v.currentTime = 0 }
      return
    }

    const io = new IntersectionObserver(entries => {
      for (const e of entries) set(e.target as HTMLVideoElement, e.isIntersecting)
    }, { threshold: 0.1 })
    for (const v of videos) io.observe(v)
    return () => io.disconnect()
  }, [])

  return null
}
