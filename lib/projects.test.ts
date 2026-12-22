import { describe, it, expect } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import { projects, getProject } from './projects'

describe('projects', () => {
  it('카드 4개를 순서대로 가진다 (2026-12-22 지영님 결정: 스틸스팟을 다시 열고, 라스트원과 자리를 바꿈)', () => {
    expect(projects.map(p => p.slug)).toEqual(['lastone', 'steply', 'stillspot', 'final'])
  })
  it('라스트원은 팀 프로젝트의 영상 파트라고 밝힌다', () => {
    expect(getProject('lastone')?.label).toBe('팀 프로젝트 · 영상 파트')
  })
  it('최종 프로젝트는 아직 열리지 않는다', () => {
    expect(getProject('final')?.ready).toBe(false)
    expect(projects.filter(p => p.ready).map(p => p.slug)).toEqual(['lastone', 'steply', 'stillspot'])
  })
  it('스틸스팟과 Steply는 라스트원과 같은 배치에 휴대폰 화면 3장을 쓰는 개인 프로젝트다', () => {
    for (const [slug, file] of [['stillspot', '스틸스팟.md'], ['steply', 'Steply.md']]) {
      const p = getProject(slug)
      expect(p?.file).toBe(file)
      expect(p?.layout).toBe('columns')
      expect(p?.imageFit).toBe('screens')
      expect(p?.images).toHaveLength(3)
      expect(p?.label).toBe('개인 프로젝트')
    }
  })
  it('Steply 카드 썸네일은 홈 화면 한 장만 쓴다 (2026-12-22 지영님 요청). 상세 표지는 3장 그대로', () => {
    const p = getProject('steply')
    expect(p?.thumb?.src).toBe('/images/cases/steply/home.webp')
    expect(p?.thumb?.src).toBe(p?.images?.[0])
    expect(p?.thumb?.alt).toBeTruthy()
    expect(projects.filter(x => x.thumb).map(x => x.slug)).toEqual(['steply'])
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
  it('열리는 케이스의 그림은 Vercel 배포 제외 목록(.vercelignore)에 걸리지 않는다 (2026-12-22: 스틸스팟을 다시 열 때 못 풀어서 그림 12장이 404)', () => {
    const ignored = existsSync('.vercelignore')
      ? readFileSync('.vercelignore', 'utf8').split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#'))
      : []
    for (const p of projects.filter(p => p.ready)) {
      const body = readFileSync(`content/${p.file}`, 'utf8')
      const srcs = [...(p.images ?? []), ...(p.thumb ? [p.thumb.src] : []), ...(body.match(/\/images\/[^\s"')]+/g) ?? [])]
      for (const src of srcs) {
        const file = `public${src}`
        for (const rule of ignored) expect(file === rule || file.startsWith(`${rule.replace(/\/$/, '')}/`), `${p.slug}: ${src} ← ${rule}`).toBe(false)
      }
    }
  })
})
