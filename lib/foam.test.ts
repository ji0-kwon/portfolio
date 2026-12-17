import { describe, it, expect } from 'vitest'
import { edgeY, edgeMask, foamDots } from './foam'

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
