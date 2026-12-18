import { describe, expect, it } from 'vitest'
import { WAVE_DIR } from './motion'
import { BAND, DIR, bandPoint, insidePaint, mirror } from './waveStrips'

it('파도 방향이 장면과 같다', () => expect(DIR).toEqual(WAVE_DIR))

describe('물빛 띠 자리', () => {
  it('네 모서리가 모두 바다 그림 안에 있다', () => {
    for (const d of BAND.depth) for (const s of BAND.side) expect(insidePaint(bandPoint(d, s))).toBe(true)
  })
  it('모래 쪽 끝은 그림 오른쪽 아래 (모래사장 앞)', () => {
    const [x, y] = bandPoint(BAND.depth[1], 0)
    expect(x).toBeGreaterThan(1.5)
    expect(y).toBeGreaterThan(0.7)
  })
})

describe('mirror (띠를 거울처럼 이어 쓰기)', () => {
  it('0 → 1 → 0으로 접힌다', () => {
    expect(mirror(0)).toBe(0)
    expect(mirror(0.25)).toBeCloseTo(0.25)
    expect(mirror(1)).toBe(1)
    expect(mirror(1.5)).toBeCloseTo(0.5)
    expect(mirror(2)).toBe(0)
  })
  it('음수도 같은 무늬', () => expect(mirror(-0.25)).toBeCloseTo(0.25))
})
