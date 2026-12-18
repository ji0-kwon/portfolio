import { describe, it, expect } from 'vitest'
import { seaShows } from './foam'

describe('seaShows (바다가 화면에 보이는가: 다 보이면 그린다)', () => {
  const h = 900
  it('장면 처음: 보인다', () => expect(seaShows(100, 0, h)).toBe(true))
  it('해변이 다 올라와도 해변 층 위쪽이 옅어 바다가 비친다', () => expect(seaShows(0, 0, h)).toBe(true))
  it('장면이 위로 조금 밀려나도 바다 띠가 걸쳐 있으면 보인다', () => expect(seaShows(0, -0.1 * h, h)).toBe(true))
  it('About까지 내려가 무대 위쪽이 화면 밖이면 안 보인다 (헤더 밑 64px만 걸쳐 있음)', () =>
    expect(seaShows(0, -(h - 64), h)).toBe(false))
})
