import { describe, expect, it } from 'vitest'
import { STOPS, decide, ease, nextStop, stepMs } from './steps'
import { sceneAt } from './scene'

describe('STOPS (첫 화면 장면이 멈추는 곳)', () => {
  it('첫 화면 → 서서 타는 서퍼와 뜻 → 해변', () => expect(STOPS).toEqual([0, 0.68, 1]))
  it('가운데 멈춤에서는 뜻이 다 보이고 서서 타는 서퍼만 있다', () => {
    const s = sceneAt(STOPS[1])
    expect(s.meanings).toBe(1)
    expect(s.ride).toBe(1)
    expect(s.paddle).toBe(0)
  })
})

describe('nextStop (다음 멈춤)', () => {
  it('아래로: 첫 화면 → 가운데', () => expect(nextStop(0, 1)).toBe(0.68))
  it('아래로: 가운데 → 해변', () => expect(nextStop(0.68, 1)).toBe(1))
  it('아래로: 해변 다음은 없다 (보통 스크롤)', () => expect(nextStop(1, 1)).toBeNull())
  it('위로: 해변 → 가운데', () => expect(nextStop(1, -1)).toBe(0.68))
  it('위로: 첫 화면 위는 없다', () => expect(nextStop(0, -1)).toBeNull())
  it('멈춤 사이에 있으면 그 방향의 가까운 멈춤', () => {
    expect(nextStop(0.3, 1)).toBe(0.68)
    expect(nextStop(0.3, -1)).toBe(0)
  })
  it('멈춤에 거의 닿아 있으면 그 다음 멈춤', () => expect(nextStop(0.675, 1)).toBe(1))
})

describe('decide (스크롤 한 번을 장면 넘김으로 바꿀지)', () => {
  // 장면 구간: 스크롤 0 ~ 2700px (400vh - 100vh, 화면 높이 900)
  const start = 0
  const end = 2700
  it('첫 화면에서 아래로 → 가운데 장면으로', () => expect(decide(0, start, end, 100)).toEqual({ to: 0.68 }))
  it('가운데에서 위로 → 첫 화면으로', () => expect(decide(0.68 * end, start, end, -100)).toEqual({ to: 0 }))
  it('해변(장면 끝)에서 아래로 → 보통 스크롤 (About으로)', () => expect(decide(end, start, end, 100)).toBeNull())
  it('About 안에서 위로 → 보통 스크롤', () => expect(decide(end + 600, start, end, -100)).toBeNull())
  it('About에서 위로 올라오다 장면 끝을 넘으면 해변에서 멈춘다', () =>
    expect(decide(end + 40, start, end, -100)).toEqual({ to: 1 }))
  it('첫 화면에서 위로 → 아무것도 하지 않음', () => expect(decide(0, start, end, -100)).toBeNull())
  it('장면 구간이 없으면 보통 스크롤', () => expect(decide(0, 0, 0, 100)).toBeNull())
})

describe('넘어가는 시간과 속도', () => {
  it('먼 장면일수록 길게: 첫 화면 → 가운데 약 1.4초, 가운데 → 해변 약 1초', () => {
    expect(stepMs(0, 0.68)).toBeCloseTo(1416)
    expect(stepMs(0.68, 1)).toBeCloseTo(984)
  })
  it('천천히 시작해 천천히 멈춘다', () => {
    expect(ease(0)).toBe(0)
    expect(ease(1)).toBe(1)
    expect(ease(0.5)).toBeCloseTo(0.5)
    expect(ease(0.1)).toBeLessThan(0.1)
    expect(ease(0.9)).toBeGreaterThan(0.9)
  })
})
