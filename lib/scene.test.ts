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
  it('처음: 큰 제목과 이름만 보이고(키워드는 두 번째 화면), 엎드린 서퍼가 해변 가까이', () => {
    expect(sceneAt(0)).toMatchObject({ first: 1, keywords: 0, meanings: 0, paddle: 1, ride: 0, wave: 0, shoreY: 100 })
  })
  it('처음 서퍼는 시안 위치·크기 (1440×900에서 가운데 1196,682 · 폭 212의 0.75배)', () => {
    expect(sceneAt(0)).toMatchObject({ surferX: 83, surferY: 76, surferScale: 0.75 })
  })
  it('엎드린 서퍼는 사라질 때까지 같은 크기, 서서 타는 서퍼는 원래 크기대로', () => {
    expect(sceneAt(0.36).surferScale).toBe(0.75)
    expect(sceneAt(0.371).surferScale).toBe(0.85)
  })
  it('파도 중: 글이 사라지고 파도가 밀려오는 중', () => {
    const s = sceneAt(0.35)
    expect(s.keywords).toBe(0)
    expect(s.wave).toBeGreaterThan(0)
    expect(s.wave).toBeLessThan(1)
  })
  it('파도는 0.04에서 밀려오기 시작해 0.64에 다 지나간다 (2026-12-22 지영님 C안: 넓혀서 천천히 보이게)', () => {
    expect(sceneAt(0.04).wave).toBe(0)
    expect(sceneAt(0.34).wave).toBeCloseTo(0.5)
    expect(sceneAt(0.64).wave).toBe(1)
  })
  it('두 번째 문구: 같은 자리에 키워드와 뜻, 서서 타는 서퍼', () => {
    expect(sceneAt(0.68)).toMatchObject({ first: 0, keywords: 1, meanings: 1, ride: 1, wave: 1 })
  })
  it('끝: 해변이 화면을 다 덮고 글은 없다', () => expect(sceneAt(1)).toMatchObject({ shoreY: 0, meanings: 0, keywords: 0 }))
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

describe('해변으로 내려가기 (카메라)', () => {
  it('가운데 멈춤(서서 타는 서퍼와 뜻)까지는 카메라 그대로', () =>
    expect(sceneAt(0.68)).toMatchObject({ camera: 0, surferScale: 1 }))
  it('해변이 올라오기 직전부터 카메라가 내려간다', () => {
    expect(sceneAt(0.78).camera).toBe(0)
    expect(sceneAt(0.9).camera).toBeGreaterThan(0)
    expect(sceneAt(1).camera).toBe(1)
  })
  it('해변으로 넘어갈 때 따로 뜨는 거품 층은 없다 (해변 그림의 거품만)', () =>
    expect(sceneAt(0.93)).not.toHaveProperty('wash'))
  it('카메라가 내려가면 서퍼도 가까워져 조금 커진다', () => expect(sceneAt(1).surferScale).toBeCloseTo(1.35))
})
