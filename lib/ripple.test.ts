import { describe, expect, it } from 'vitest'
import { CALM_AWAY, calm, glyphBox, kick, overText, rippleAt, settled } from './ripple'

describe('제목 일렁임 (마우스를 움직이면 큰 제목이 물결처럼 흔들린다)', () => {
  it('마우스가 움직이지 않으면 힘이 생기지 않는다', () => expect(kick(0, 0)).toBe(0))
  it('움직인 거리만큼 힘이 커진다', () => {
    expect(kick(0, 120)).toBeGreaterThan(0)
    expect(kick(0, 240)).toBeGreaterThan(kick(0, 120))
  })
  it('아무리 많이 움직여도 힘은 1을 넘지 않는다', () => expect(kick(0.9, 5000)).toBe(1))

  it('글자에서 벗어나면 금방 멈춘다 (0.3초 뒤 20분의 1 아래)', () => expect(calm(1, 0.3, CALM_AWAY)).toBeLessThan(0.05))
  it('시간이 지나면 힘이 잦아든다 (1초 뒤 4분의 1 아래)', () => {
    expect(calm(1, 0)).toBe(1)
    expect(calm(1, 1)).toBeLessThan(0.25)
    expect(calm(1, 1)).toBeGreaterThan(0)
  })

  it('힘이 없으면 글자가 전혀 흔들리지 않는다', () => expect(rippleAt(0, 0, 180).scale).toBe(0))
  it('가장 세게 흔들리면 글자 크기의 18%만큼 (180px 글자에서 32.4px, 12-21 지영님: 더 크게)', () =>
    expect(rippleAt(3, 1, 180).scale).toBeCloseTo(32.4))
  it('글자가 작아지면 물결 무늬도 같은 비율로 촘촘해진다', () => {
    const big = rippleAt(2, 1, 180)
    const small = rippleAt(2, 1, 90)
    expect(small.freqX).toBeCloseTo(big.freqX * 2)
    expect(small.freqY).toBeCloseTo(big.freqY * 2)
  })
  it('물결은 가로로 길다 (줄마다 좌우로 흔들리는 물 그림자처럼)', () => {
    const r = rippleAt(1, 1, 180)
    expect(r.freqY).toBeGreaterThan(r.freqX * 4)
  })
  it('시간이 흐르면 물결 무늬가 바뀐다', () => expect(rippleAt(0.5, 1, 180).freqY).not.toBeCloseTo(rippleAt(1.5, 1, 180).freqY))

  describe('마우스가 글자 위에 있을 때만 (12-21 지영님 요청: 딱 글자 위 영역에서만)', () => {
    // 글자 하나의 실제 모양 크기: 글자 시작점 x, 기준선 y와 글꼴이 알려 주는 잉크 크기로 잰다
    const metrics = { actualBoundingBoxLeft: 2, actualBoundingBoxRight: 60, actualBoundingBoxAscent: 120, actualBoundingBoxDescent: 3 }
    it('글자 모양 크기만큼의 칸', () =>
      expect(glyphBox(100, 300, metrics)).toEqual({ left: 98, right: 160, top: 180, bottom: 303 }))
    // 1440 화면의 I · R 두 글자 칸 (그 사이 띄어쓰기는 칸이 없다)
    const glyphs = [glyphBox(97, 300, { ...metrics, actualBoundingBoxRight: 40 }), glyphBox(180, 300, metrics)]
    it('글자 위면 반응한다', () => expect(overText(200, 250, glyphs)).toBe(true))
    it('글자 사이 띄어쓰기에서는 반응하지 않는다', () => expect(overText(160, 250, glyphs)).toBe(false))
    it('글자 위아래 줄 간격에서는 반응하지 않는다', () => expect(overText(200, 170, glyphs)).toBe(false))
    it('제목 밖 바다에서는 반응하지 않는다', () => expect(overText(1000, 250, glyphs)).toBe(false))
  })

  it('힘과 흔들림이 거의 0이 되면 멈춘다', () => {
    expect(settled(0.001, 0.001)).toBe(true)
    expect(settled(0.2, 0.001)).toBe(false)
    expect(settled(0.001, 0.2)).toBe(false)
  })
})
