import { describe, it, expect } from 'vitest'
import { hero } from './hero'

describe('첫 화면 문구 (지영님이 정한 그대로)', () => {
  it('이름', () => expect(hero.name).toBe('권지영 · Product Designer'))
  it('대표 키워드 세 줄', () => expect(hero.keywords).toEqual(['Focus.', 'Direct.', 'Make.']))
  it('한 줄 소개', () => expect(hero.intro).toBe('AI와 함께 만들고, 기준은 직접 정하는 프로덕트 디자이너'))
  it('키워드 옆 뜻 (A안)', () =>
    expect(hero.meanings).toEqual(['사용자가 막히는 곳에 초점을 맞춘다', 'AI를 자유롭게 쓰되 방향과 결과는 내가 통제한다', '처음부터 끝까지 만들어 낸다']))
})
