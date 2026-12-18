import { describe, expect, it } from 'vitest'
import { parseCase } from './caseContent'

const MD = `# 스틸스팟 (STILL-SPOT)

> 작품 속 장소를 한 곳에서! 스틸스팟

**팀 프로젝트의 영상 파트를 맡았다.** 게임 전체를 혼자 만든 것이 아니다.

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
