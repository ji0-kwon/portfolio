import { describe, it, expect } from 'vitest'
import { projects, getProject } from './projects'

describe('projects', () => {
  it('카드 3개를 순서대로 가진다', () => {
    expect(projects.map(p => p.slug)).toEqual(['stillspot', 'lastone', 'final'])
  })
  it('라스트원은 팀 프로젝트의 영상 파트라고 밝힌다', () => {
    expect(getProject('lastone')?.label).toBe('팀 프로젝트 · 영상 파트')
  })
  it('최종 프로젝트는 아직 열리지 않는다', () => {
    expect(getProject('final')?.ready).toBe(false)
    expect(projects.filter(p => p.ready).map(p => p.slug)).toEqual(['stillspot', 'lastone'])
  })
  it('없는 주소는 undefined', () => {
    expect(getProject('abc')).toBeUndefined()
  })
})
