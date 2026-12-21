/**
 * 첫 화면 큰 제목의 일렁임 계산 (2026-12-21 지영님 요청: 마우스를 움직이면 제목 글자도 일렁이게).
 * 마우스가 움직인 만큼 힘(energy)이 생기고, 시간이 지나면 잦아든다.
 * 화면에서는 SVG 물결 필터(feTurbulence + feDisplacementMap)의 값으로 쓴다. 브라우저 없이 시험할 수 있게 순수 함수로 둔다.
 */

/** 이 거리(px)만큼 움직이면 힘이 0에서 1까지 찬다 (글자 칸이 작아서 짧게 움직여도 차게) */
const FULL_DIST = 400
/** 글자 위에 있는 동안 잦아드는 빠르기 (1초에 약 5분의 1로) */
const CALM_RATE = 1.6
/** 글자에서 벗어났을 때 잦아드는 빠르기 (0.3초면 거의 멈춘다. 12-21 지영님: 글자 위에서만) */
export const CALM_AWAY = 10
/** 가장 세게 흔들릴 때 글자 크기 대비 흔들림 (18%, 12-21 지영님: 더 크게) */
const MAX_SHIFT = 0.18
/** 물결 무늬를 맞춘 글자 크기 (1440 화면의 제목 180px) */
const BASE_FONT = 180

/** 마우스가 dist(px) 움직였을 때 새 힘. 1을 넘지 않는다 */
export function kick(energy: number, dist: number): number {
  return Math.min(1, energy + Math.max(0, dist) / FULL_DIST)
}

/** dt초가 지난 뒤의 힘. 글자에서 벗어나 있으면 rate에 CALM_AWAY를 준다 */
export function calm(energy: number, dt: number, rate = CALM_RATE): number {
  return energy * Math.exp(-dt * rate)
}

/**
 * 시간 t(초)와 흔들림 크기 amp(0~1), 제목 글자 크기(px) → 필터 값.
 * freqX·freqY: 물결 무늬의 촘촘함(baseFrequency). 가로로 긴 물결이라 줄마다 좌우로 흔들린다.
 * scale: 글자가 밀리는 폭(px).
 */
export function rippleAt(t: number, amp: number, fontPx: number): { freqX: number; freqY: number; scale: number } {
  const k = BASE_FONT / fontPx
  return {
    freqX: (0.004 + 0.0012 * Math.sin(t * 1.7)) * k,
    freqY: (0.03 + 0.008 * Math.cos(t * 1.3)) * k,
    scale: amp * fontPx * MAX_SHIFT,
  }
}

/** 힘과 흔들림이 모두 거의 0이면 멈춘다 */
export const settled = (energy: number, amp: number) => energy < 0.002 && amp < 0.002

type Box = { left: number; top: number; right: number; bottom: number }

/** 글꼴이 알려 주는 글자 하나의 잉크 크기 (canvas measureText 결과) */
type InkMetrics = {
  actualBoundingBoxLeft: number
  actualBoundingBoxRight: number
  actualBoundingBoxAscent: number
  actualBoundingBoxDescent: number
}

/** 글자 시작점 x와 기준선 baseline에 놓인 글자 하나가 실제로 칠해지는 칸 (띄어쓰기·줄 간격은 빠진다) */
export function glyphBox(x: number, baseline: number, m: InkMetrics): Box {
  return {
    left: x - m.actualBoundingBoxLeft,
    right: x + m.actualBoundingBoxRight,
    top: baseline - m.actualBoundingBoxAscent,
    bottom: baseline + m.actualBoundingBoxDescent,
  }
}

/** 마우스 (x, y)가 글자 칸 가운데 하나 안에 있는지 */
export function overText(x: number, y: number, glyphs: Box[]): boolean {
  return glyphs.some((b) => x >= b.left && x <= b.right && y >= b.top && y <= b.bottom)
}
