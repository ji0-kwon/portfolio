import { describe, expect, it } from 'vitest'
import { nextReveal, shouldPlayLoop } from './reveal'

// 결과 장면 영상: 화면에 보일 때만 재생, 움직임 줄이기면 첫 화면(그림)에 멈춤 (2026-12-20)
describe('shouldPlayLoop', () => {
  it('화면에 보이면 재생한다', () => {
    expect(shouldPlayLoop({ visible: true, reducedMotion: false })).toBe(true)
  })
  it('화면 밖에 있으면 멈춰 둔다 (배터리 아끼기)', () => {
    expect(shouldPlayLoop({ visible: false, reducedMotion: false })).toBe(false)
  })
  it('움직임 줄이기를 켠 사람에게는 재생하지 않는다', () => {
    expect(shouldPlayLoop({ visible: true, reducedMotion: true })).toBe(false)
  })
})

// 컨셉 그림 조각이 모이는 움직임 (2026-12-19 지영님 요청, 2026-12-20 다시 모이게)
// armed: 조각을 바깥에 숨겨 둔 상태, shown: 조각이 모여 그림이 보이는 상태
const still = { armed: false, shown: false }
const ready = { armed: true, shown: false }
const done = { armed: true, shown: true }

describe('nextReveal', () => {
  it('화면 밖에 있는 그림은 조각을 숨겨 두고 기다린다', () => {
    expect(nextReveal(still, { visible: false, ratio: 0, reducedMotion: false })).toEqual(ready)
  })

  it('기다리던 그림이 35% 넘게 보이면 조각이 모인다', () => {
    expect(nextReveal(ready, { visible: true, ratio: 0.4, reducedMotion: false })).toEqual(done)
  })

  it('조금만 보일 때는 아직 모이지 않는다', () => {
    expect(nextReveal(ready, { visible: true, ratio: 0.1, reducedMotion: false })).toEqual(ready)
  })

  it('처음부터 화면에 보이던 그림은 숨기지 않는다 (보이던 그림이 깜빡 사라지지 않게)', () => {
    expect(nextReveal(still, { visible: true, ratio: 0.8, reducedMotion: false })).toEqual(still)
  })

  it('모인 그림이 화면 밖으로 완전히 나가면 다시 흩어 두어, 돌아오면 또 모인다', () => {
    const out = nextReveal(done, { visible: false, ratio: 0, reducedMotion: false })
    expect(out).toEqual(ready)
    expect(nextReveal(out, { visible: true, ratio: 0.5, reducedMotion: false })).toEqual(done)
  })

  it('반쯤 걸쳐 있을 때는 모인 그대로 둔다', () => {
    expect(nextReveal(done, { visible: true, ratio: 0.1, reducedMotion: false })).toEqual(done)
  })

  it('움직임 줄이기를 켠 사람에게는 움직이지 않고 늘 보여 준다', () => {
    expect(nextReveal(still, { visible: false, ratio: 0, reducedMotion: true })).toEqual(still)
    expect(nextReveal(done, { visible: false, ratio: 0, reducedMotion: true })).toEqual(still)
  })
})
