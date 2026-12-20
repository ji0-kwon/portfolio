import { describe, it, expect } from 'vitest'
import { existsSync } from 'node:fs'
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
    expect(projects.filter(p => p.ready).map(p => p.slug)).toEqual(['lastone'])
  })
  it('스틸스팟(1차 프로젝트)은 화면 속 사진 출처를 확인할 때까지 비워 둔다 (2026-12-18 지영님 결정)', () => {
    const p = getProject('stillspot')
    expect(p?.ready).toBe(false)
    expect(p?.summary).toBe('준비 중')
    expect(p?.images).toBeUndefined()
  })
  it('없는 주소는 undefined', () => {
    expect(getProject('abc')).toBeUndefined()
  })
  it('라스트원은 시안을 최종으로 삼아 왼쪽 제목 | 오른쪽 글 배치를 쓰고, 글은 라스트원.md 하나다 (2026-12-20 지영님 결정)', () => {
    const p = getProject('lastone')
    expect(p?.layout).toBe('columns')
    expect(p?.file).toBe('라스트원.md')
    expect(p?.title).toBe('라스트원')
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
