// 결과 장면 캐러셀 (라스트원, 2026-12-20 지영님 요청: 끌어서 넘기기)
// 손으로 끌고 던지는 느낌을 Apple 방식(빠르기 이어받기, 멈출 곳 내다보기, 튕기지 않는 스프링)으로 계산한다.

export type Sample = { x: number; t: number }

/** 마우스 왼쪽 버튼을 누르고 있을 때만 끈다. 손가락(터치)은 브라우저 기본 스크롤에 맡긴다 */
export function isHeld({ pointerType, buttons }: { pointerType: string; buttons: number }): boolean {
  return pointerType !== 'touch' && (buttons & 1) === 1
}

export const MAX_VELOCITY = 4000

/** 손을 뗄 때의 빠르기(px/초). 마지막 100ms 안의 움직임만 보고, 초당 4000px을 넘지 않는다 */
export function velocityFrom(samples: Sample[]): number {
  const last = samples[samples.length - 1]
  if (!last) return 0
  const first = samples.find(s => s.t >= last.t - 100)
  if (!first || first === last || last.t === first.t) return 0
  const v = ((last.x - first.x) / (last.t - first.t)) * 1000
  return Math.max(-MAX_VELOCITY, Math.min(MAX_VELOCITY, v))
}

/** 던진 빠르기로 얼마나 더 갈지 (Apple 'Designing Fluid Interfaces'의 감속 공식) */
export function projectScroll(velocity: number, deceleration = 0.998): number {
  return ((velocity / 1000) * deceleration) / (1 - deceleration)
}

/** 내다본 위치에서 가장 가까운 장의 위치 */
export function pickSnap(points: number[], projected: number): number {
  return points.reduce((best, p) => (Math.abs(p - projected) < Math.abs(best - projected) ? p : best), points[0] ?? 0)
}

/** 튕기지 않는 스프링(감쇠비 1)의 t초 뒤 위치. response는 목표에 닿는 빠르기(초) */
export function springAt(t: number, from: number, to: number, velocity: number, response = 0.4): number {
  const w = (2 * Math.PI) / response
  const d = from - to
  return to + (d + (velocity + w * d) * t) * Math.exp(-w * t)
}
