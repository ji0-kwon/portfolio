import { describe, it, expect } from 'vitest'
import { hero } from './hero'

describe('첫 화면 문구 (지영님이 정한 그대로)', () => {
  it('이름', () => expect(hero.name).toBe('권지영 · Product Designer'))
  it('대표 키워드 세 줄', () => expect(hero.keywords).toEqual(['Focus.', 'Direct.', 'Make.']))
  it('한 줄 소개', () => expect(hero.intro).toBe('AI와 함께 만들고, 기준은 직접 정하는 프로덕트 디자이너'))
})
