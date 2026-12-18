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
