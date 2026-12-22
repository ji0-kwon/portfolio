import { existsSync, readFileSync } from 'node:fs'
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

  it('요약 맨 위에 배경이 있으면 배경부터 01이고, 문제·해결은 그 안에 든다 (2026-12-19 지영님 요청)', () => {
    const withBackground = parseCase('# 제목\n\n> 한 줄\n\n### 배경\n글\n\n### 문제\n글\n\n### 해결\n글\n\n## 컨셉\n글\n\n## 링크\n- a')
    expect(caseSteps(withBackground)).toEqual([
      { id: 's0', num: '01', title: '배경' },
      { id: 's1', num: '02', title: '컨셉' },
    ])
  })

  it('요약에 제목이 없는 글은 본문 구간부터 01이다', () => {
    const steps = caseSteps(parseCase('# 제목\n\n> 한 줄\n\n## 과정\n글\n\n## 링크\n- a'))
    expect(steps).toEqual([{ id: 's1', num: '01', title: '과정' }])
  })
})

// 2026-12-19 뼈대를 적용한 시안(라스트원2)을 2026-12-20 지영님 결정으로 최종 라스트원으로 삼음
describe('라스트원 케이스 글 (시안을 최종으로)', () => {
  const doc = parseCase(readFileSync('content/라스트원.md', 'utf8'))
  const body = (title: string) => doc.sections.find(s => s.title === title)?.blocks.map(b => b.html).join('') ?? ''
  const visible = doc.sections.flatMap(s => s.blocks.map(b => b.html.replace(/<!--[\s\S]*?-->/g, ''))).join('')

  it('컨셉에는 갈라진 컨셉 그림이 있고, 조각 5개가 같은 한 점(화면 아래 가운데)에서 갈라진다 (2026-12-19 지영님 요청, 그림 교체)', () => {
    const concept = body('컨셉')
    const fig = concept.match(/<figure class="shatter">[\s\S]*?<\/figure>/)?.[0] ?? ''
    expect(fig).toContain('/images/cases/lastone/concept.webp')
    // 다 모인 뒤 보이는 한 장: 화면 읽기 프로그램용 설명이 있다
    expect(fig).toMatch(/<img class="shard-base"[^>]*alt="[^"]+"/)
    const shards = [...fig.matchAll(/<img class="shard" [^>]*clip-path:polygon\(([^)]*)\)/g)]
    expect(shards).toHaveLength(5)
    const centers = new Set(shards.map(m => m[1].split(',')[0].trim()))
    expect([...centers]).toEqual(['49.48% 100.00%'])
    expect(concept).not.toContain('그림 자리')
  })

  it('구간은 문제 → 컨셉 → 과정 → 결과 → 배운 점 → 링크 순서다 (배운 점은 12-20에 뺐다가 2026-12-22 지영님 답으로 다시 넣음)', () => {
    expect(doc.sections.map(s => s.title)).toEqual(['문제', '컨셉', '과정', '결과', '배운 점', '링크'])
  })

  it('배운 점은 지영님 답(스토리보드, 프롬프트 규칙, AI가 나에게 질문하게 하기)으로 쓴다', () => {
    for (const word of ['스토리보드', '프롬프트 규칙', '다음에 할 일']) expect(body('배운 점')).toContain(word)
  })

  it('링크를 뺀 구간은 모두 요점 한 문장(인용문)으로 시작한다', () => {
    for (const s of doc.sections.filter(s => s.title !== '링크')) {
      expect(s.blocks[0].html.trim().startsWith('<blockquote>'), s.title).toBe(true)
    }
  })

  it('팀 프로젝트의 영상 파트라고 밝힌다', () => {
    const meta = Object.fromEntries(doc.meta.map(m => [m.label, m.value]))
    expect(meta['형태']).toBe('팀 프로젝트')
    expect(meta['내 역할']).toContain('영상 파트')
  })

  it('배경 아래에는 문제배경 그림이 있다', () => {
    const problem = body('문제')
    expect(problem).toContain('problem-bg.webp')
    expect(problem.indexOf('problem-bg.webp')).toBeGreaterThan(problem.indexOf('<h3>배경</h3>'))
    // 문제 구간에는 배경만 둔다: 소제목 문제·해결은 뺀다 (2026-12-20 지영님 요청)
    expect(problem).not.toContain('<h3>문제</h3>')
    expect(problem).not.toContain('<h3>해결</h3>')
    expect(problem).not.toContain('app-title.webp')
    // 배경 아래 두 칸: 왼쪽 문제배경 사진, 오른쪽 아이폰 목업 (2026-12-19 지영님 요청)
    const pair = problem.match(/<figure class="wide pair">[\s\S]*?<\/figure>/)?.[0] ?? ''
    expect(pair.indexOf('problem-bg.webp')).toBeGreaterThan(-1)
    expect(pair.indexOf('mockup.webp')).toBeGreaterThan(pair.indexOf('problem-bg.webp'))
    // 라운드 2·3 전후 그림은 시안에서 뺐다 (2026-12-20 지영님 결정)
    expect(body('과정')).not.toContain('fill-before.webp')
    // 결과 숫자(stats)는 시안에서 뺐다 (2026-12-20 지영님 결정)
    expect(body('결과')).not.toContain('class="stats"')
  })

  it('링크는 버튼으로 보일 짧은 이름을 단다', () => {
    for (const name of ['게임', 'GitHub', '시연 영상']) expect(body('링크')).toContain(`>${name}</a>`)
  })

  it('시안 파일(라스트원2.md)은 따로 남기지 않는다 (2026-12-20 지영님 결정)', () => {
    expect(existsSync('content/라스트원2.md')).toBe(false)
  })

  it('숫자 범위의 물결표(~)가 취소선으로 바뀌지 않는다', () => {
    expect(body('과정')).toContain('14.9~85.1%')
  })

  it('화면에 자리 표시나 확인 필요 글자가 보이지 않는다', () => {
    for (const s of ['(이미지 삽입)', '(실제 화면)', '확인 필요', '<del>']) expect(visible).not.toContain(s)
  })

  it('결과의 장면 7개(1번 밤바다 섬은 빼고, CCTV 복도 2장면 추가)는 그 장면만 5초 안으로 반복 재생하는 영상이고, 그 장면 그림이 첫 화면이다 (2026-12-20 지영님 요청)', () => {
    const result = body('결과')
    const videos = [...result.matchAll(/<video [^>]*><\/video>/g)].map(m => m[0])
    const order = [2, 3, 4, 5, 6, 7, 8]
    expect(videos).toHaveLength(order.length)
    expect(result).not.toContain('result-1.mp4')
    videos.forEach((v, i) => {
      expect(v).toContain(`src="/images/cases/lastone/result-${order[i]}.mp4"`)
      expect(v).toContain(`poster="/images/cases/lastone/scene-${order[i]}.webp"`)
      for (const attr of ['autoplay', 'muted', 'loop', 'playsinline']) expect(v).toMatch(new RegExp(`\\s${attr}[\\s>]`))
      expect(v).toMatch(/aria-label="[^"]+"/)
    })
    expect(result).not.toMatch(/<img [^>]*scene-\d\.webp/)
  })

  it('글은 ~습니다 말투로 쓴다: "~다."로 끝나는 문장이 없다 (2026-12-20 지영님 요청)', () => {
    const text = visible.replace(/<[^>]+>/g, ' ')
    const plain = [...text.matchAll(/[^.\s]*(?<!니)다\./g)].map(m => m[0])
    expect(plain).toEqual([])
  })
})

// 2026-12-22 지영님 결정: 스틸스팟 자리에 Steply. 뼈대(_뼈대.md) 순서, 문제 구간에는 배경·해결만
describe('Steply 케이스 글', () => {
  const doc = parseCase(readFileSync('content/Steply.md', 'utf8'))
  const body = (title: string) => doc.sections.find(s => s.title === title)?.blocks.map(b => b.html).join('') ?? ''
  const visible = doc.sections.flatMap(s => s.blocks.map(b => b.html.replace(/<!--[\s\S]*?-->/g, ''))).join('')

  it('구간은 문제 → 컨셉 → 과정 → 결과 → 배운 점 → 링크 순서다 (배운 점은 2026-12-22 지영님 확인으로 넣음)', () => {
    expect(doc.sections.map(s => s.title)).toEqual(['문제', '컨셉', '과정', '결과', '배운 점', '링크'])
  })

  it('배운 점은 외부 데이터가 멈출 때를 다루고, 다음에 할 일은 하나다', () => {
    expect(body('배운 점')).toContain('외부 데이터를 가져다 쓰는 서비스는')
    expect(body('배운 점').match(/다음에 할 일/g)).toHaveLength(1)
  })

  it('링크를 뺀 구간은 모두 요점 한 문장(인용문)으로 시작한다', () => {
    for (const s of doc.sections.filter(s => s.title !== '링크')) {
      expect(s.blocks[0].html.trim().startsWith('<blockquote>'), s.title).toBe(true)
    }
  })

  it('문제 구간에 소제목 "문제"가 또 나오지 않는다 (2026-12-21 지영님 요청)', () => {
    expect(body('문제')).not.toContain('<h3>문제</h3>')
    expect(body('문제')).toContain('<h3>배경</h3>')
  })

  it('글에 쓴 그림은 모두 파일이 있고 설명(alt)이 있다', () => {
    const imgs = [...visible.matchAll(/<img [^>]*>/g)].map(m => m[0])
    expect(imgs.length).toBeGreaterThan(0)
    for (const img of imgs) {
      const src = img.match(/src="([^"]+)"/)?.[1] ?? ''
      expect(existsSync(`public${src}`), src).toBe(true)
      expect(img).toMatch(/alt="[^"]+"/)
    }
  })

  it('측정하지 않은 결과는 측정하지 못했다고 밝힌다', () => {
    expect(body('결과')).toContain('아직 측정하지 못함')
  })

  it('나이 구간의 물결표(~)가 취소선으로 바뀌지 않는다', () => {
    expect(visible).not.toContain('<del>')
    expect(body('문제')).toContain('14~15 / 16~18 / 19~24세')
  })
})
