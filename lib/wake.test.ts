import { describe, it, expect } from 'vitest'
import { wakePower, emit, stepDrops, ringStrength, type Drop } from './wake'

describe('물자국: 멈추면 생기지 않는다 (모터처럼 보이지 않게)', () => {
  it('서퍼가 안 움직이면 힘이 0', () => expect(wakePower(0, 0, 1440, 0.016)).toBe(0))
  it('힘이 0이면 점이 안 생긴다', () => expect(emit(0, 0, 0.016).count).toBe(0))
})

describe('물자국: 움직이면 생긴다', () => {
  it('빠르게 움직이면 힘이 커진다', () => expect(wakePower(0, 2000, 1440, 0.1)).toBeGreaterThan(0.3))
  it('힘이 있으면 점이 생긴다', () => expect(emit(0.5, 1, 0.016).count).toBeGreaterThanOrEqual(1))
  it('남은 몫은 다음 프레임으로 넘긴다', () => {
    const r = emit(0.5, 1, 0.016)
    expect(r.carry).toBeGreaterThanOrEqual(0)
    expect(r.carry).toBeLessThan(1)
  })
})

describe('stepDrops', () => {
  const drop = (age: number): Drop => ({ x: 0, y: 0, vx: 10, vy: 0, age, life: 1, size: 4 })
  it('수명이 지나면 사라진다', () => expect(stepDrops([drop(0.99), drop(0)], 0.05, 100)).toHaveLength(1))
  it('움직인다', () => expect(stepDrops([drop(0)], 0.1, 100)[0].x).toBeCloseTo(1))
  it('상한을 넘으면 오래된 것부터 버린다', () => {
    const many = Array.from({ length: 10 }, () => drop(0))
    expect(stepDrops(many, 0.01, 4)).toHaveLength(4)
  })
})

describe('ringStrength (쉬는 동안 보드 둘레 물결 고리)', () => {
  it('멈추면 고리가 또렷하다', () => expect(ringStrength(0, 0)).toBe(1))
  it('움직이거나 숨으면 사라진다', () => {
    expect(ringStrength(1, 0)).toBe(0)
    expect(ringStrength(0, 1)).toBe(0)
  })
})
