import { describe, it, expect } from 'vitest'
import { edgeY, edgeMask, foamDots, seaShows } from './foam'

describe('edgeY (해변 물결선)', () => {
  it('해변 층 윗부분 0~0.2 안에 있다', () => {
    for (let i = 0; i <= 100; i++) {
      const y = edgeY(i / 100)
      expect(y).toBeGreaterThanOrEqual(0)
      expect(y).toBeLessThanOrEqual(0.2)
    }
  })
  it('오른쪽(해변 쪽)이 더 아래로 기운다', () => expect(edgeY(1)).toBeGreaterThan(edgeY(0)))
})

describe('edgeMask', () => {
  it('SVG 그림 주소', () => expect(edgeMask().startsWith('data:image/svg+xml')).toBe(true))
})

describe('foamDots (미리 그려 두는 거품)', () => {
  it('물결선 가까이에 빽빽하다', () => {
    const dots = foamDots(800)
    const near = dots.filter((d) => d.y < 0.25).length
    const far = dots.filter((d) => d.y > 0.75).length
    expect(near).toBeGreaterThan(far * 3)
  })
  it('같은 seed면 같은 모양', () => expect(foamDots(50, 7)).toEqual(foamDots(50, 7)))
  it('요청한 개수만큼', () => expect(foamDots(120)).toHaveLength(120))
})

describe('seaShows (바다가 화면에 보이는가: 다 보이면 그린다)', () => {
  const h = 900
  it('장면 처음: 보인다', () => expect(seaShows(100, 0, h)).toBe(true))
  it('해변이 다 올라와도 물결선 위로 바다 띠가 남아 보인다', () => expect(seaShows(0, 0, h)).toBe(true))
  it('장면이 위로 조금 밀려나도 바다 띠가 걸쳐 있으면 보인다', () => expect(seaShows(0, -0.1 * h, h)).toBe(true))
  it('About까지 내려가 무대 위쪽이 화면 밖이면 안 보인다 (헤더 밑 64px만 걸쳐 있음)', () =>
    expect(seaShows(0, -(h - 64), h)).toBe(false))
})
