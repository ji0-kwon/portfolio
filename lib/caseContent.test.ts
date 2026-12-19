import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { caseSteps, parseCase } from './caseContent'

const MD = `# 스틸스팟 (STILL-SPOT)

> 작품 속 장소를 한 곳에서! 스틸스팟

**팀 프로젝트의 영상 파트를 맡았다.** 게임 전체를 혼자 만든 것이 아니다.

<figure class="shots"><img src="/app.webp" alt="게임 화면"></figure>

## 기본 정보

| 항목 | 내용 |
|---|---|
| 기간 | 2026.10.28 - 11.03 |
| 형태 | 개인 프로젝트 |

---

## 1. 문제

**피로감을 느낀다**

| 답변 | 비율 |
|---|---|
| 바로 찾았다 | 27% (3명) |

<figure class="pair"><img src="/a.webp" alt="전"><figcaption>고치기 전</figcaption></figure>

### 기존 환경의 한계
블로그를 오간다.

---

## 6. 링크
- 서비스: https://example.com
- GitHub: [저장소](https://github.com/ji0-kwon/still-spot)
`

describe('parseCase', () => {
  const doc = parseCase(MD)

  it('제목은 한글 이름과 괄호 속 영어 이름으로 나눈다', () => {
    expect(doc.title).toBe('스틸스팟')
    expect(doc.en).toBe('STILL-SPOT')
  })

  it('첫 인용문은 한 줄 설명이 된다', () => {
    expect(doc.tagline).toBe('작품 속 장소를 한 곳에서! 스틸스팟')
  })

  it('첫 구간 앞의 글은 표지 아래 소개로 남긴다 (라스트원의 팀 프로젝트 문장)', () => {
    expect(doc.introHtml).toContain('<strong>팀 프로젝트의 영상 파트를 맡았다.</strong>')
  })

  it('첫 구간 앞의 그림은 요약 글과 따로 모아, 요약 아래에 넓게 놓는다', () => {
    expect(doc.introFigures).toEqual(['<figure class="shots"><img src="/app.webp" alt="게임 화면"></figure>'])
    expect(doc.introHtml).not.toContain('<figure')
  })

  it('기본 정보 표는 표지의 항목 목록이 되고 본문 구간에서는 빠진다', () => {
    expect(doc.meta).toEqual([
      { label: '기간', value: '2026.10.28 - 11.03' },
      { label: '형태', value: '개인 프로젝트' },
    ])
    expect(doc.sections.map(s => s.title)).toEqual(['1. 문제', '6. 링크'])
  })

  it('구간 안의 글과 그림을 순서대로 나눠 둔다 (그림은 figure 덩어리)', () => {
    const kinds = doc.sections[0].blocks.map(b => b.kind)
    expect(kinds).toEqual(['text', 'figure', 'text'])
    expect(doc.sections[0].blocks[1].html).toContain('<figure class="pair">')
  })

  it('구분선(---)은 본문에 넣지 않는다', () => {
    const all = doc.sections.flatMap(s => s.blocks.map(b => b.html)).join('')
    expect(all).not.toContain('<hr')
  })

  it('표는 휴대폰에서 옆으로 밀 수 있게 감싼다', () => {
    expect(doc.sections[0].blocks[0].html).toContain('<div class="table-wrap"><table>')
  })

  it('밖으로 나가는 주소는 링크가 되고 새 탭에서 열린다', () => {
    const html = doc.sections[1].blocks[0].html
    expect(html).toContain('<a href="https://example.com" target="_blank" rel="noopener noreferrer">https://example.com</a>')
    expect(html).toContain('<a href="https://github.com/ji0-kwon/still-spot" target="_blank" rel="noopener noreferrer">저장소</a>')
  })

  it('구간마다 겹치지 않는 id가 붙는다', () => {
    expect(doc.sections.map(s => s.id)).toEqual(['s1', 's2'])
  })
})

// 2026-12-19 지영님 결정: 참고 사이트 구조로 과감히 줄이기
describe('라스트원 케이스 글', () => {
  const doc = parseCase(readFileSync('content/라스트원.md', 'utf8'))
  const body = doc.sections.flatMap(s => s.blocks.map(b => b.html)).join('')

  it('맨 위 요약에서 문제와 해결을 먼저 말하고, 팀 프로젝트의 영상 파트라고 밝힌다', () => {
    expect(doc.introHtml).toContain('<h3>문제</h3>')
    expect(doc.introHtml).toContain('<h3>해결</h3>')
    expect(doc.introHtml).toContain('팀 프로젝트')
    expect(doc.introHtml).toContain('영상 파트')
  })

  it('문제 다음은 역할·판단 → 과정 → 결과 → 배운 점 → 링크 순서다 (CLAUDE.md)', () => {
    expect(doc.sections.map(s => s.title)).toEqual(['내 역할 · 판단', '과정', '결과', '배운 점', '링크'])
  })

  it('요약 아래에 게임 화면 그림 한 덩어리를 둔다', () => {
    expect(doc.introFigures).toHaveLength(1)
  })

  it('표는 AI가 한 것 / 내가 결정한 것 하나만 남긴다', () => {
    expect(body.match(/<table>/g)).toHaveLength(1)
    expect(body).toContain('AI가 한 것')
  })

  it('디자인 증거(다른 안과 비교, 고치기 전후 화면)는 그림으로 남긴다', () => {
    expect(body).toContain('round2-old.webp')
    expect(body).toContain('fill-before.webp')
    expect(body).toContain('fill-after.webp')
  })

  it('숫자 범위의 물결표(~)가 취소선으로 바뀌지 않는다', () => {
    expect(doc.introHtml + body).not.toContain('<del>')
    expect(body).toContain('14.9~85.1%')
  })

  it('확인되지 않은 내용 표시가 남아 있지 않다', () => {
    expect(doc.introHtml + body).not.toContain('확인 필요')
  })
})

// 2026-12-19 지영님 결정: 두 번째 참고 사이트(Norrø)에서 목차와 번호만 가져오기
describe('caseSteps (목차와 번호)', () => {
  const doc = parseCase(`# 제목

> 한 줄

### 문제
글

### 해결
글

## 기본 정보

| 항목 | 내용 |
|---|---|
| 기간 | 5일 |

## 내 역할 · 판단
글

## 과정
글

## 결과
글

## 배운 점
글

## 링크
- 게임: https://example.com
`)

  it('맨 위 요약의 문제가 01이고, 이어서 본문 구간 순서대로 번호를 붙인다', () => {
    expect(caseSteps(doc)).toEqual([
      { id: 's0', num: '01', title: '문제' },
      { id: 's1', num: '02', title: '내 역할 · 판단' },
      { id: 's2', num: '03', title: '과정' },
      { id: 's3', num: '04', title: '결과' },
      { id: 's4', num: '05', title: '배운 점' },
    ])
  })

  it('링크 구간은 번호와 목차에서 뺀다', () => {
    expect(caseSteps(doc).map(s => s.title)).not.toContain('링크')
  })

  it('요약에 문제가 없는 글은 본문 구간부터 01이다', () => {
    const steps = caseSteps(parseCase('# 제목\n\n> 한 줄\n\n## 과정\n글\n\n## 링크\n- a'))
    expect(steps).toEqual([{ id: 's1', num: '01', title: '과정' }])
  })
})
