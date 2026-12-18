import { describe, it, expect } from 'vitest'
import { approach, isPhone, renderScale, frameDue, waveFront, coverage, descend, WAVE_DIR, WAVE_LENGTH } from './motion'

describe('approach (진행률이 스크롤을 부드럽게 따라감)', () => {
  it('시간이 안 흐르면 그대로', () => expect(approach(0.2, 0.8, 0)).toBe(0.2))
  it('오래 지나면 목표에 닿는다', () => expect(approach(0.2, 0.8, 10)).toBeCloseTo(0.8))
  it('목표를 넘지 않는다', () => {
    const v = approach(0.2, 0.8, 0.016)
    expect(v).toBeGreaterThan(0.2)
    expect(v).toBeLessThan(0.8)
  })
})

describe('isPhone', () => {
  it('터치 화면이면 휴대폰', () => expect(isPhone(1024, 1366, true)).toBe(true))
  it('좁은 화면이면 휴대폰', () => expect(isPhone(390, 844, false)).toBe(true))
  it('넓은 마우스 화면은 아님', () => expect(isPhone(1440, 900, false)).toBe(false))
})

describe('renderScale (선명도)', () => {
  it('휴대폰은 1배까지', () => expect(renderScale({ dpr: 3, width: 390, phone: true })).toBe(1))
  it('PC는 1.5배와 폭 1800px까지', () => expect(renderScale({ dpr: 2, width: 1440, phone: false })).toBe(1.25))
  it('1배 화면은 1', () => expect(renderScale({ dpr: 1, width: 1440, phone: false })).toBe(1))
})

describe('frameDue (휴대폰은 쉴 때 1초에 30번)', () => {
  it('휴대폰, 쉬는 중, 20ms 뒤에는 건너뛴다', () => expect(frameDue(1020, 1000, false, true)).toBe(false))
  it('휴대폰, 쉬는 중, 40ms 뒤에는 그린다', () => expect(frameDue(1040, 1000, false, true)).toBe(true))
  it('휴대폰, 쉬는 중, 60Hz 두 프레임이 조금 짧게 와도(32ms) 그린다', () =>
    expect(frameDue(1032, 1000, false, true)).toBe(true))
  it('휴대폰도 스크롤 중에는 매번', () => expect(frameDue(1010, 1000, true, true)).toBe(true))
  it('PC는 매번', () => expect(frameDue(1010, 1000, false, false)).toBe(true))
})

describe('waveFront (파도 앞선 위치)', () => {
  it('시작은 화면 밖 왼쪽 위', () => expect(waveFront(0, 1.6)).toBe(-0.45))
  it('끝은 파도 꼬리까지 화면 밖', () =>
    expect(waveFront(1, 1.6)).toBeCloseTo(1.6 * WAVE_DIR[0] + WAVE_DIR[1] + WAVE_LENGTH))
})

describe('coverage (파도가 서퍼를 덮은 정도)', () => {
  it('앞선이 아직 멀면 0', () => expect(coverage(0.55, 0.54, 0, 1.6)).toBe(0))
  it('앞선이 지나가면 1', () => expect(coverage(0.55, 0.54, 2, 1.6)).toBe(1))
})

describe('descend (해변으로 내려가는 카메라: 바다 그림 확대와 보는 자리)', () => {
  it('내려가기 전에는 그대로', () => expect(descend(0)).toEqual({ zoom: 0, pos: [0.3, 0.5] }))
  it('다 내려가면 바다가 크게(가깝게) 보이고, 그림 아래쪽(해변 쪽)을 본다', () => {
    const end = descend(1)
    expect(end.zoom).toBeCloseTo(0.75)
    expect(end.pos[1]).toBeGreaterThan(0.5)
    for (const v of end.pos) expect(v).toBeLessThanOrEqual(1)
  })
  it('천천히 시작해 천천히 멈춘다', () => {
    expect(descend(0.1).zoom).toBeLessThan(0.075)
    expect(descend(0.5).zoom).toBeCloseTo(0.375)
    expect(descend(0.9).zoom).toBeGreaterThan(0.675)
  })
})
