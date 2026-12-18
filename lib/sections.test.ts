import { describe, it, expect } from 'vitest'
import { activeSection, headerTone } from './sections'

const tops = [{ id: 'top', top: 0 }, { id: 'about', top: 3600 }, { id: 'projects', top: 4400 }, { id: 'contact', top: 5600 }]

describe('activeSection', () => {
  it('맨 위에서는 top', () => expect(activeSection(tops, 0, 64)).toBe('top'))
  it('구간 시작선이 메뉴 아래에 닿으면 그 구간', () => expect(activeSection(tops, 4400 - 64, 64)).toBe('projects'))
  it('닿기 직전(여유 1px 밖)에는 이전 구간', () => expect(activeSection(tops, 4400 - 66, 64)).toBe('about'))
  it('구간 시작이 소수점 위치여도 메뉴로 이동하면 그 구간 (1280px 화면)', () => expect(activeSection([{ id: 'a', top: 0 }, { id: 'b', top: 100.04 }], 36, 64)).toBe('b'))
  it('끝을 넘어도 마지막 구간', () => expect(activeSection(tops, 99999, 64)).toBe('contact'))
  it('페이지 맨 아래에 닿으면 마지막 구간 (짧은 Contact도 표시)', () => expect(activeSection(tops, 4336, 64, true)).toBe('contact'))
  it('맨 아래가 아니면 원래대로', () => expect(activeSection(tops, 4336, 64, false)).toBe('projects'))
})

describe('headerTone', () => {
  it('바다 위에서는 sea', () => expect(headerTone(0, 3600, 64)).toBe('sea'))
  it('바다 끝이 메뉴 아래로 지나가면 sand', () => expect(headerTone(3600 - 64, 3600, 64)).toBe('sand'))
  // 해변 그림의 밝은 물가(lightTop부터)가 메뉴 가운데까지 오면 바탕 없이 글자만 바다색
  it('밝은 물가가 메뉴 가운데에 닿으면 shore', () => expect(headerTone(3000 - 32, 3600, 64, 3000)).toBe('shore'))
  it('메뉴 가운데가 아직 어두운 물 위면 sea', () => expect(headerTone(3000 - 33, 3600, 64, 3000)).toBe('sea'))
  it('바다 끝이 지나가면 밝은 물가보다 sand가 먼저', () => expect(headerTone(3600 - 64, 3600, 64, 3000)).toBe('sand'))
})
