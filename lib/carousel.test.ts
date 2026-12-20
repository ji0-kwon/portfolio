import { describe, expect, it } from 'vitest'
import { isHeld, pickSnap, projectScroll, springAt, velocityFrom } from './carousel'

// 2026-12-20 지영님 "마우스만 갖다대도 움직여. 드래그 할 때만 움직여야지"
describe('isHeld: 마우스 왼쪽 버튼을 누르고 있을 때만 끈다', () => {
  it('마우스를 올리기만 하면(버튼 안 누름) 끌지 않는다', () => {
    expect(isHeld({ pointerType: 'mouse', buttons: 0 })).toBe(false)
  })
  it('왼쪽 버튼을 누르고 있으면 끈다 (다른 버튼과 같이 눌러도)', () => {
    expect(isHeld({ pointerType: 'mouse', buttons: 1 })).toBe(true)
    expect(isHeld({ pointerType: 'mouse', buttons: 3 })).toBe(true)
  })
  it('오른쪽 버튼만 누르면 끌지 않는다', () => {
    expect(isHeld({ pointerType: 'mouse', buttons: 2 })).toBe(false)
  })
  it('손가락(터치)은 브라우저 기본 스크롤에 맡긴다', () => {
    expect(isHeld({ pointerType: 'touch', buttons: 1 })).toBe(false)
  })
})

// 결과 장면 캐러셀 (라스트원, 2026-12-20 지영님 요청: 끌어서 넘기기)
describe('velocityFrom: 손을 뗄 때의 빠르기(px/초)', () => {
  it('최근 움직임으로 빠르기를 잰다', () => {
    expect(velocityFrom([{ x: 0, t: 0 }, { x: 50, t: 50 }])).toBe(1000)
  })
  it('100ms보다 오래된 움직임은 빼고 잰다 (멈췄다 놓으면 0에 가깝다)', () => {
    expect(velocityFrom([{ x: 0, t: 0 }, { x: 200, t: 100 }, { x: 200, t: 300 }])).toBe(0)
  })
  it('아주 빠르게 던져도 초당 4000px을 넘지 않는다 (한 번에 끝까지 날아가지 않게)', () => {
    expect(velocityFrom([{ x: 0, t: 0 }, { x: 240, t: 2 }])).toBe(4000)
    expect(velocityFrom([{ x: 0, t: 0 }, { x: -240, t: 2 }])).toBe(-4000)
  })
  it('움직임이 하나뿐이면 0', () => {
    expect(velocityFrom([{ x: 10, t: 5 }])).toBe(0)
  })
})

describe('projectScroll: 던진 빠르기로 멈출 곳 내다보기', () => {
  it('빠르기 0이면 그 자리', () => {
    expect(projectScroll(0)).toBe(0)
  })
  it('초당 1000px로 던지면 약 499px 더 간다 (Apple 감속 0.998)', () => {
    expect(projectScroll(1000)).toBeCloseTo(499, 0)
    expect(projectScroll(-1000)).toBeCloseTo(-499, 0)
  })
})

describe('pickSnap: 멈출 장 고르기', () => {
  const points = [0, 300, 600, 900]
  it('내다본 위치에서 가장 가까운 장', () => {
    expect(pickSnap(points, 320)).toBe(300)
    expect(pickSnap(points, 470)).toBe(600)
  })
  it('처음과 끝을 넘으면 첫 장·끝 장', () => {
    expect(pickSnap(points, -100)).toBe(0)
    expect(pickSnap(points, 2000)).toBe(900)
  })
})

describe('springAt: 멈추는 움직임 (튕기지 않는 스프링)', () => {
  it('시작은 지금 위치에서', () => {
    expect(springAt(0, 120, 300, 0)).toBe(120)
  })
  it('충분히 지나면 목표에 닿는다', () => {
    expect(springAt(3, 120, 300, 0)).toBeCloseTo(300, 1)
  })
  it('처음 빠르기가 0이면 목표를 넘지 않는다', () => {
    let prev = 0
    for (let t = 0; t <= 2; t += 0.02) {
      const x = springAt(t, 0, 300, 0)
      expect(x).toBeLessThanOrEqual(300.001)
      expect(x).toBeGreaterThanOrEqual(prev - 0.001)
      prev = x
    }
  })
  it('손의 빠르기를 이어받는다: 같은 시간에 빠르기가 있으면 더 멀리 가 있다', () => {
    expect(springAt(0.05, 0, 300, 2000)).toBeGreaterThan(springAt(0.05, 0, 300, 0))
  })
})
