import { describe, it, expect } from 'vitest'
import { valueAt, progressOf, sceneAt, seaEdge } from './scene'

describe('valueAt', () => {
  it('키프레임 사이는 직선', () => expect(valueAt([[0, 0], [1, 100]], 0.25)).toBe(25))
  it('범위 밖은 끝값', () => {
    expect(valueAt([[0.2, 5], [1, 9]], 0)).toBe(5)
    expect(valueAt([[0, 5], [0.8, 9]], 1)).toBe(9)
  })
})

describe('progressOf', () => {
  it('구간 시작에서 0, 끝에서 1', () => {
    expect(progressOf(0, 3600, 900, 0)).toBe(0)
    expect(progressOf(0, 3600, 900, 2700)).toBe(1)
    expect(progressOf(0, 3600, 900, 1350)).toBe(0.5)
  })
  it('튕겨서 범위를 벗어나도 0~1', () => {
    expect(progressOf(0, 3600, 900, -80)).toBe(0)
    expect(progressOf(0, 3600, 900, 5000)).toBe(1)
  })
})

describe('sceneAt', () => {
  it('처음: 첫 문장이 보이고 서퍼는 해변 가까이', () => {
    expect(sceneAt(0)).toMatchObject({ line1: 1, line2: 0, surferX: 70, surferY: 68, surferRot: 0, surferOpacity: 1, waveOpacity: 0, shoreY: 100 })
  })
  it('넘어짐: 서퍼가 사라지고 파도가 덮는다', () => {
    expect(sceneAt(0.45)).toMatchObject({ surferOpacity: 0, waveOpacity: 1 })
  })
  it('다시 일어섬: 둘째 문장과 서퍼가 보인다', () => {
    expect(sceneAt(0.75)).toMatchObject({ line1: 0, line2: 1, surferOpacity: 1 })
  })
  it('끝: 모래가 화면을 다 덮는다', () => expect(sceneAt(1).shoreY).toBe(0))
  it('범위 밖은 처음/끝 모습', () => {
    expect(sceneAt(-0.2)).toEqual(sceneAt(0))
    expect(sceneAt(1.3)).toEqual(sceneAt(1))
  })
})

describe('seaEdge (모래가 시작되는 위치)', () => {
  it('처음에는 화면 아래 끝', () => expect(seaEdge(0, 3600, 900, 0)).toBe(900))
  it('모래가 올라오는 중에는 화면 안', () => expect(seaEdge(0, 3600, 900, 2565)).toBeCloseTo(2565 + 225))
  it('장면 끝에서는 화면 맨 위', () => expect(seaEdge(0, 3600, 900, 2700)).toBe(2700))
  it('장면이 지나가도 그 자리에 머문다', () => expect(seaEdge(0, 3600, 900, 3200)).toBe(2700))
  it('움직임 줄이기(구간이 화면 하나)면 구간 끝', () => expect(seaEdge(0, 900, 900, 0)).toBe(900))
  it('해변 그림은 위쪽이 바다라, 모래는 그림 윗선보다 sandFrom만큼 아래에서 시작한다', () =>
    expect(seaEdge(0, 3600, 900, 2700, 0.8)).toBeCloseTo(2700 + 0.8 * 900))
  it('sandFrom이 있어도 구간 끝을 넘지 않는다', () => expect(seaEdge(0, 3600, 900, 3200, 1.5)).toBe(3600))
})
