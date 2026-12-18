/**
 * 첫 화면 장면을 한 번 스크롤에 한 장면씩 넘긴다 (지영님 결정, 2026-12-18: 3장면).
 * 여기는 계산만 둔다. 휠·터치·키보드 연결은 components/useSceneSteps.ts.
 */
import { clamp01 } from './motion'

/** 장면이 멈추는 진행 위치 (0~1): 첫 화면 → 서서 타는 서퍼와 키워드 옆 뜻 → 해변(About 모래로 이어짐) */
export const STOPS = [0, 0.68, 1]

/** 멈춤에 이만큼 가까우면 이미 닿은 것으로 본다 */
const NEAR = 0.01

/** 진행 p에서 dir 방향(1 아래, -1 위)의 다음 멈춤. 없으면 null */
export function nextStop(p: number, dir: 1 | -1, stops = STOPS): number | null {
  if (dir > 0) return stops.find((s) => s > p + NEAR) ?? null
  for (let i = stops.length - 1; i >= 0; i--) if (stops[i] < p - NEAR) return stops[i]
  return null
}

/**
 * 스크롤 한 번(위치 y, 움직인 양 delta px)을 장면 넘김으로 바꿀지 정한다.
 * start~end는 장면이 진행되는 스크롤 구간. null이면 보통 스크롤에 맡긴다.
 */
export function decide(y: number, start: number, end: number, delta: number): { to: number } | null {
  if (end <= start || delta === 0) return null
  const dir = delta > 0 ? 1 : -1
  if (y > end + 1) {
    // About 쪽에서 위로 올라오다 장면 끝을 넘으려 하면 해변 장면에서 한 번 멈춘다
    return dir < 0 && y + delta < end ? { to: 1 } : null
  }
  const to = nextStop(clamp01((y - start) / (end - start)), dir)
  return to === null ? null : { to }
}

/** 넘어가는 시간(ms): 먼 장면일수록 길게 */
export function stepMs(from: number, to: number): number {
  return 600 + 1200 * Math.abs(to - from)
}

/** 천천히 시작해 천천히 멈추는 곡선 */
export function ease(k: number): number {
  return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2
}

/* ── 휴대폰에서 손가락으로 밀 때 (애플식, 2026-12-18 지영님 요청) ──
   누르는 동안 장면이 손가락을 그대로 따라오고, 놓으면 그 속도를 이어받아 스프링으로 다음 장면에 멈춘다.
   넘어가는 도중에 다시 잡으면 그 자리에서 멈추고, 반대로 밀면 되돌아간다. */

/** 손가락으로 이만큼(px) 밀어야 다음 장면으로 넘어간다 (놓는 순간의 속도로 더 갈 거리도 더해서 잰다) */
export const SWIPE_MIN = 64

/** 놓는 순간 속도(px/s)로 더 갈 거리(px). 애플의 감속 투사식이고, 0.99는 빨리 멈추는 쪽 */
export function project(v: number, rate = 0.99): number {
  return ((v / 1000) * rate) / (1 - rate)
}

/** 진행 p에서 가장 가까운 멈춤 */
export function nearestStop(p: number, stops = STOPS): number {
  return stops.reduce((a, b) => (Math.abs(b - p) < Math.abs(a - p) ? b : a))
}

/** 기준 멈춤 anchor에서 travel(px, +아래)만큼 밀었을 때 멈출 곳. 한 번에 한 장면만 넘긴다 */
export function swipeTarget(anchor: number, travel: number, min = SWIPE_MIN, stops = STOPS): number {
  if (Math.abs(travel) < min) return anchor
  return nextStop(anchor, travel > 0 ? 1 : -1, stops) ?? anchor
}

/** 놓는 순간의 속도(px/s): 마지막 0.1초 동안 움직인 만큼. 멈췄다가(0.08초 넘게) 놓으면 0 */
export function releaseVelocity(samples: { t: number; y: number }[], now: number): number {
  if (samples.length < 2) return 0
  const last = samples[samples.length - 1]
  if (now - last.t > 80) return 0
  const first = samples.find((s) => last.t - s.t <= 100) ?? samples[0]
  const dt = last.t - first.t
  return dt > 0 ? ((last.y - first.y) / dt) * 1000 : 0
}

/** 스프링이 목표에 닿는 빠르기(초). 출렁임 없음(감쇠 1). 멈춘 채 시작하면 약 1.2초에 닿는다 */
export const SPRING_RESPONSE = 0.8

/** 출렁임 없는 스프링을 dt초만큼 움직인다. 지금 위치와 속도에서 이어 가므로 언제든 목표를 바꿀 수 있다 */
export function springStep(
  x: number,
  v: number,
  target: number,
  dt: number,
  response = SPRING_RESPONSE,
): { x: number; v: number } {
  const w = (2 * Math.PI) / response
  const u = x - target
  const c = v + w * u
  const e = Math.exp(-w * dt)
  const nu = (u + c * dt) * e
  return { x: target + nu, v: (c - w * (u + c * dt)) * e }
}

/** 목표에 다 닿았는지 */
export function settled(x: number, v: number, target: number): boolean {
  return Math.abs(x - target) < 0.5 && Math.abs(v) < 4
}

/** 끝을 over(px)만큼 넘었을 때 실제로 따라올 거리: 넘을수록 덜 따라온다 (dim은 화면 높이) */
export function rubberband(over: number, dim: number, c = 0.55): number {
  return (over * dim * c) / (dim + c * Math.abs(over))
}
