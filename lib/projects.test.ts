import { describe, it, expect } from 'vitest'
import { existsSync } from 'node:fs'
import { projects, getProject } from './projects'

describe('projects', () => {
  it('카드 3개를 순서대로 가진다', () => {
    expect(projects.map(p => p.slug)).toEqual(['steply', 'lastone', 'final'])
  })
  it('라스트원은 팀 프로젝트의 영상 파트라고 밝힌다', () => {
    expect(getProject('lastone')?.label).toBe('팀 프로젝트 · 영상 파트')
  })
  it('최종 프로젝트는 아직 열리지 않는다', () => {
    expect(getProject('final')?.ready).toBe(false)
    expect(projects.filter(p => p.ready).map(p => p.slug)).toEqual(['steply', 'lastone'])
  })
  it('스틸스팟 자리에 Steply가 들어가고, 라스트원과 같은 배치에 휴대폰 화면 3장을 쓴다 (2026-12-22 지영님 결정)', () => {
    expect(getProject('stillspot')).toBeUndefined()
    const p = getProject('steply')
    expect(p?.file).toBe('Steply.md')
    expect(p?.layout).toBe('columns')
    expect(p?.imageFit).toBe('screens')
    expect(p?.images).toHaveLength(3)
    expect(p?.label).toBe('개인 프로젝트')
  })
  it('스틸스팟 글은 지우지 않고 남겨 둔다', () => {
    expect(existsSync('content/스틸스팟.md')).toBe(true)
  })
  it('없는 주소는 undefined', () => {
    expect(getProject('abc')).toBeUndefined()
  })
  it('라스트원은 시안을 최종으로 삼아 왼쪽 제목 | 오른쪽 글 배치를 쓰고, 글은 라스트원.md 하나다 (2026-12-20 지영님 결정)', () => {
    const p = getProject('lastone')
    expect(p?.layout).toBe('columns')
    expect(p?.file).toBe('라스트원.md')
    expect(p?.title).toBe('LASTONE')
  })
  it('시안 주소(lastone2)는 더 이상 없다', () => {
    expect(getProject('lastone2')).toBeUndefined()
    expect(existsSync('content/라스트원2.md')).toBe(false)
  })
  it('열리는 케이스는 글 파일과 카드 그림이 있고, 한 줄 설명에 자리 표시가 남아 있지 않다', () => {
    for (const p of projects.filter(p => p.ready)) {
      expect(p.file && existsSync(`content/${p.file}`)).toBe(true)
      expect(p.images?.length).toBeGreaterThan(0)
      for (const src of p.images ?? []) expect(existsSync(`public${src}`)).toBe(true)
      expect(p.summary).not.toContain('자리')
    }
  })
})
