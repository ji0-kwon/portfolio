import { describe, it, expect } from 'vitest'
import { hero } from './hero'

describe('히어로 문구 (2026-12-21 지영님 피그마 시안 그대로)', () => {
  it('첫 화면 큰 제목 세 줄', () => expect(hero.title).toEqual(['I ride', 'the wave', 'of AI']))
  it('제목에서 기울여 쓰는 낱말은 제목 안에 있다', () => {
    expect(hero.titleItalic).toBe('wave')
    expect(hero.title.some((line) => line.includes(hero.titleItalic))).toBe(true)
  })
  it('이름', () => expect(hero.name).toBe('권지영 · Product Designer'))
  it('두 번째 화면에는 한 줄 소개 없이 키워드와 뜻만 (12-21 지영님: 삭제)', () => expect(hero).not.toHaveProperty('intro'))
  it('대표 키워드 세 줄', () => expect(hero.keywords).toEqual(['Focus.', 'Direct.', 'Make.']))
  it('키워드 옆 뜻', () =>
    expect(hero.meanings).toEqual(['사용자가 막히는 지점에 집중합니다', 'AI를 자유롭게 쓰되, 방향과 결과는 직접 세웁니다', '프로덕트를 직접 구현하고 검증합니다']))
})
