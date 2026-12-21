import { describe, it, expect } from 'vitest'
import { focusScrollX, segmentFill, snapPoints } from './hscroll'

describe('snapPoints', () => {
  // 카드 560, 간격 24 → 카드 왼쪽: 0, 584, 1168, 1752 / 끝까지 1112
  it('끝을 넘는 카드는 끝 자리로 모으고 겹치는 자리는 하나만 남긴다', () => {
    expect(snapPoints([0, 584, 1168, 1752], 1112)).toEqual([0, 584, 1112])
  })
  it('움직일 거리가 없으면 0 한 자리뿐이다', () => {
    expect(snapPoints([0, 300], 0)).toEqual([0])
    expect(snapPoints([], -10)).toEqual([0])
  })
  it('휴대폰처럼 끝이 카드 자리와 맞지 않아도 끝 자리를 넣는다', () => {
    expect(snapPoints([0, 303, 606, 909], 925)).toEqual([0, 303, 606, 909, 925])
  })
})

describe('segmentFill', () => {
  it('처음에는 모든 칸이 비어 있다', () => {
    expect([0, 1, 2, 3].map(i => segmentFill(0, i, 4))).toEqual([0, 0, 0, 0])
  })
  it('왼쪽 칸부터 차례로 채운다', () => {
    expect([0, 1, 2, 3].map(i => segmentFill(0.375, i, 4))).toEqual([1, 0.5, 0, 0])
  })
  it('끝까지 가면 모든 칸이 찬다', () => {
    expect([0, 1, 2, 3].map(i => segmentFill(1, i, 4))).toEqual([1, 1, 1, 1])
  })
  it('범위를 벗어난 값은 0~1로 자른다', () => {
    expect(segmentFill(-0.2, 0, 4)).toBe(0)
    expect(segmentFill(1.3, 3, 4)).toBe(1)
    expect(segmentFill(0.5, 0, 0)).toBe(0)
  })
})

describe('focusScrollX', () => {
  // 보이는 폭 1200, 카드 560, 간격 24 → 카드 왼쪽: 0, 584, 1168, 1752 / 끝까지 1112
  it('이미 다 보이는 카드면 그대로 둔다', () => {
    expect(focusScrollX(584, 560, 0, 1200, 1112)).toBe(0)
  })
  it('오른쪽에 잘린 카드는 오른쪽 끝이 보이게 민다', () => {
    expect(focusScrollX(1168, 560, 0, 1200, 1112)).toBe(528)
  })
  it('왼쪽으로 지나간 카드는 왼쪽 끝이 보이게 되돌린다', () => {
    expect(focusScrollX(0, 560, 600, 1200, 1112)).toBe(0)
  })
  it('끝 카드도 끝까지 민 거리보다 더 가지 않는다', () => {
    expect(focusScrollX(1752, 560, 0, 1200, 1112)).toBe(1112)
  })
})
