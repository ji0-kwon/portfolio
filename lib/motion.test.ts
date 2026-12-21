import { describe, it, expect } from 'vitest'
import { approach, isPhone, renderScale, frameDue, waveFront, coverage, descend, rideSway, WAVE_DIR, WAVE_LENGTH } from './motion'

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

describe('rideSway (서서 타는 서퍼의 움직임, 12-21 지영님 요청: 타는 중에도 눈에 보이게)', () => {
  const at = (n: number) => rideSway(n * 0.05)
  const all = Array.from({ length: 400 }, (_, i) => at(i))
  it('좌우 14px, 위아래 8px, 기울기 6도 안에서 움직인다 (232px 서퍼 기준)', () => {
    for (const s of all) {
      expect(Math.abs(s.x)).toBeLessThanOrEqual(14)
      expect(Math.abs(s.y)).toBeLessThanOrEqual(8)
      expect(Math.abs(s.rot)).toBeLessThanOrEqual(6)
    }
  })
  it('눈에 보일 만큼 움직인다 (좌우로 10px 넘게, 4도 넘게 기운다)', () => {
    expect(Math.max(...all.map((s) => Math.abs(s.x)))).toBeGreaterThan(10)
    expect(Math.max(...all.map((s) => Math.abs(s.rot)))).toBeGreaterThan(4)
  })
  it('4초 안에 한 번 좌우로 꺾는다 (느려서 멈춘 것처럼 보이지 않게)', () => {
    const xs = Array.from({ length: 81 }, (_, i) => rideSway(i * 0.05).x)
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(20)
  })
  it('보드를 꺾는 쪽으로 몸도 기운다 (좌우와 기울기가 같은 쪽)', () => {
    for (const s of all) if (Math.abs(s.x) > 0.5) expect(Math.sign(s.rot)).toBe(Math.sign(s.x))
  })
})
