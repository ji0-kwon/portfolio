import { approach, clamp01 } from './motion'

/** 서퍼 뒤 물자국 점 하나. 위치·속도는 화면 px, 나이·수명은 초. */
export type Drop = { x: number; y: number; vx: number; vy: number; age: number; life: number; size: number }

/** 물자국의 세기 0~1. 서퍼가 스크롤로 움직인 속도로만 정한다 (가만히 있으면 0 → 모터처럼 보이지 않게). */
export function wakePower(prev: number, speed: number, width: number, dt: number): number {
  return approach(prev, clamp01(speed / (width * 0.12)), dt, 6)
}

/** 이번 프레임에 뿌릴 점 개수. 소수 몫은 carry로 다음 프레임에 넘긴다. */
export function emit(carry: number, power: number, dt: number): { count: number; carry: number } {
  const total = carry + dt * 60 * power
  const count = Math.floor(total)
  return { count, carry: total - count }
}

/** 점을 움직이고 나이를 더한 뒤, 수명이 다한 점을 버리고 최근 max개만 남긴다. */
export function stepDrops(drops: Drop[], dt: number, max: number): Drop[] {
  const alive: Drop[] = []
  for (const d of drops) {
    const next = { ...d, x: d.x + d.vx * dt, y: d.y + d.vy * dt, age: d.age + dt }
    if (next.age < next.life) alive.push(next)
  }
  return alive.length > max ? alive.slice(alive.length - max) : alive
}

/** 쉬는 동안 보드 둘레에 퍼지는 물결 고리의 세기. 움직이거나 파도에 덮이면 사라진다. */
export function ringStrength(power: number, hidden: number): number {
  return (1 - power) * (1 - hidden)
}
