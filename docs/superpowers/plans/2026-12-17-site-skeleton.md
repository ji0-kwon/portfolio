# 사이트 뼈대 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 바다(스크롤 장면) → 해변(About · Projects · Contact)으로 이어지는 한 페이지 포트폴리오의 틀을 자리 표시 내용으로 만든다.

**Architecture:** Next.js App Router 한 페이지(`app/page.tsx`)와 상세 페이지 자리(`app/projects/[slug]`). 계산은 순수 함수(`lib/`)로 두고 Vitest로 시험한다. 장면은 스크롤 위치 → 진행률(0~1) → `sceneAt()` 값 → CSS 변수로 화면에 반영한다(프레임마다 React를 다시 그리지 않음).

**Tech Stack:** Next.js(최신), React, TypeScript, Vitest, `pretendard` npm 패키지, `next/font/google`의 Instrument Serif. 그 밖의 도구는 쓰지 않는다.

**Spec:** `docs/superpowers/specs/2026-12-17-site-skeleton-design.md`, 규칙은 `DESIGN.md`

## Global Constraints

- 색은 3개만: 바다 `#07264E`, 모래 `#EDE1CE`, 보드 `#FFD049`. 옅은 색은 이 셋의 투명도로만(보조 글자 최소 70%, 카드 바탕 = 모래 위 바다 8%). 모래 위 노란 글자 금지.
- 글꼴: 한글·본문·숫자·로고 = Pretendard(`'Pretendard Variable'`), 영어 구간 제목 = Instrument Serif 400(보통/기울임). Instrument Serif를 굵게 만들지 않는다. 메뉴 글자는 일단 Pretendard 500.
- 글자 크기(PC 1440 / 휴대폰 390, 그 사이는 `clamp()`로 이어짐): 영어 구간 제목 88/48·1.0, 첫 화면 문장 64/34·1.25(700), 케이스 제목 40/28·1.3(700), 중간 제목 24/20·1.4(600), 본문 18/16·1.7(400), 작은 글자 14/13·1.5(500). 큰 한글 제목 자간 -0.02em. 본문 최대 폭 680px. 13px 미만 금지.
- 여백: 8px 단위. 양옆 PC 80 / 휴대폰 20, 내용 최대 폭 1200, 구간 사이 PC 160 / 휴대폰 96, 카드 사이 24/16, 카드 모서리 16px, 누르는 것 최소 44×44px.
- 움직임은 위치·크기·기울기·투명도만. 흐림 효과를 움직이지 않는다. 스크롤 속도를 바꾸지 않는다. 움직임 도구(GSAP 등) 금지.
- `prefers-reduced-motion: reduce`이면 장면은 멈춘 화면, 메뉴는 바로 이동.
- 이미지 파일을 쓰지 않는다(서퍼·파도·사진은 도형과 "자리" 글자로).
- `<html lang="ko">`. 라스트원 카드에는 항상 "팀 프로젝트 · 영상 파트"를 표시한다.
- 실제 연락처를 넣지 않는다("이메일 · GitHub 자리"). push·배포하지 않는다.

## Review Focus

1. 주소에 `#projects`를 붙여 바로 열기 → Projects에 도착하고, 제목이 메뉴에 가려지지 않고, Projects 메뉴가 표시된다. (Task 2: `activeSection` 시험 + `scroll-padding-top`, Task 4에서 브라우저 확인)
2. iPhone처럼 위·아래로 튕겨서 스크롤이 0보다 작거나 끝을 넘을 때 → 장면이 첫/끝 모습에서 멈춘다. (Task 3: `sceneAt(-0.2)`, `sceneAt(1.3)`, `progressOf` 범위 밖 시험)
3. 창 크기를 바꾸거나 휴대폰을 돌릴 때 → 진행률을 새 크기로 다시 계산한다. (Task 3: `resize` 때 다시 재기, `progressOf` 시험)
4. 390px 화면 → 가로 스크롤이 생기지 않고 카드가 한 줄에 하나씩 쌓인다. (Task 4: `document.documentElement.scrollWidth <= innerWidth` 확인)
5. 없는 상세 주소(`/projects/abc`) → 404 화면. (Task 1: `getProject('abc')`가 `undefined`)

---

### Task 1: Next.js 틀, 디자인 값, 정적인 구간들

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `vitest.config.ts`, `.claude/launch.json`
- Create: `app/layout.tsx`, `app/globals.css`, `app/page.tsx`, `app/projects/[slug]/page.tsx`
- Create: `components/About.tsx`, `components/Projects.tsx`, `components/Contact.tsx`
- Create: `lib/projects.ts`, `lib/projects.test.ts`

**Interfaces:**
- Produces: `type Project = { slug: string; title: string; summary: string; label?: string; ready: boolean }`, `projects: Project[]`, `getProject(slug: string): Project | undefined`
- Produces: 구간 id `top`(바다), `about`, `projects`, `contact`. CSS 변수 `--sea`, `--sand`, `--board`, `--gutter`, `--header-h`(64px).

- [ ] **Step 1:** `npm init -y` 후 설치: `npm i next@latest react@latest react-dom@latest pretendard` / `npm i -D typescript @types/react @types/react-dom @types/node vitest`. 스크립트: `dev: next dev`, `build: next build`, `start: next start`, `test: vitest run`. (`create-next-app`은 폴더에 다른 파일이 있어 쓰지 않는다.)
- [ ] **Step 2: 실패하는 시험 작성** `lib/projects.test.ts`

```ts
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
```

- [ ] **Step 3:** `npm test` → FAIL(모듈 없음)
- [ ] **Step 4:** `lib/projects.ts` 작성. 제목: 스틸스팟 / 라스트원 / 최종 프로젝트. summary는 모두 `'해결한 문제 한 줄 자리'`, 최종 프로젝트만 `'준비 중'`.
- [ ] **Step 5:** `npm test` → PASS
- [ ] **Step 6:** `app/globals.css`에 Global Constraints의 색·크기·여백을 CSS 변수와 `clamp()`로 옮긴다(390px→1440px 사이 직선). `html { scroll-behavior: smooth; scroll-padding-top: var(--header-h) }`, 움직임 줄이기에서는 `auto`. `body` 바탕은 모래.
- [ ] **Step 7:** `app/layout.tsx`: `lang="ko"`, `import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css'`, Instrument Serif(`weight: '400'`, `style: ['normal','italic']`, `subsets: ['latin']`, `variable: '--font-serif'`). 제목 `portfolio`.
- [ ] **Step 8:** `app/page.tsx`: `<section id="top">`(바다색, 화면 높이, "첫 문장 자리"/"한 줄 소개 자리" 글자만) → `<About/>`(사진 자리 상자, "권지영 · Product Designer", "소개 자리") → `<Projects/>`(Instrument Serif 기울임 "Projects", `projects`로 카드 3개: 대표 화면 자리 상자 + 제목 + label + summary, `ready`면 `/projects/[slug]` 링크) → `<Contact/>`("Contact me", "이메일 · GitHub 자리"). 카드는 PC 3열, 720px 아래 1열.
- [ ] **Step 9:** `app/projects/[slug]/page.tsx`: `generateStaticParams`는 `ready`인 것만, 없으면 `notFound()`. 내용: 제목, "케이스 내용 자리 (12/18)", 홈으로 돌아가는 링크(`/#projects`).
- [ ] **Step 10:** `.claude/launch.json`에 `npm run dev`(port 3000) 설정. `npm run build` → 성공, `/projects/stillspot`, `/projects/lastone`이 정적 페이지로 나온다.
- [ ] **Step 11: 커밋** `git add package.json package-lock.json tsconfig.json next.config.ts vitest.config.ts .claude/launch.json app components lib && git commit`

### Task 2: 메뉴와 지금 구간 표시

**Files:**
- Create: `lib/sections.ts`, `lib/sections.test.ts`, `components/Header.tsx`
- Modify: `app/page.tsx`(Header 추가)

**Interfaces:**
- Consumes: 구간 id `top`, `about`, `projects`, `contact`
- Produces: `activeSection(tops: { id: string; top: number }[], y: number, headerH: number): string`, `headerTone(y: number, seaBottom: number, headerH: number): 'sea' | 'sand'`

- [ ] **Step 1: 실패하는 시험** `lib/sections.test.ts`

```ts
import { describe, it, expect } from 'vitest'
import { activeSection, headerTone } from './sections'

const tops = [{ id: 'top', top: 0 }, { id: 'about', top: 3600 }, { id: 'projects', top: 4400 }, { id: 'contact', top: 5600 }]

describe('activeSection', () => {
  it('맨 위에서는 top', () => expect(activeSection(tops, 0, 64)).toBe('top'))
  it('구간 시작선이 메뉴 아래에 닿으면 그 구간', () => expect(activeSection(tops, 4400 - 64, 64)).toBe('projects'))
  it('닿기 직전에는 이전 구간', () => expect(activeSection(tops, 4400 - 65, 64)).toBe('about'))
  it('끝을 넘어도 마지막 구간', () => expect(activeSection(tops, 99999, 64)).toBe('contact'))
})

describe('headerTone', () => {
  it('바다 위에서는 sea', () => expect(headerTone(0, 3600, 64)).toBe('sea'))
  it('바다 끝이 메뉴 아래로 지나가면 sand', () => expect(headerTone(3600 - 64, 3600, 64)).toBe('sand'))
})
```

- [ ] **Step 2:** `npm test` → FAIL
- [ ] **Step 3:** `lib/sections.ts` 구현. `activeSection`: `top <= y + headerH`인 것 중 마지막 id. `headerTone`: `y + headerH >= seaBottom`이면 `'sand'`.
- [ ] **Step 4:** `npm test` → PASS
- [ ] **Step 5:** `components/Header.tsx`(`'use client'`): 고정, 높이 `--header-h`. 왼쪽 `<a href="#top">portfolio</a>`(Pretendard 700), 오른쪽 About/Projects/Contact(`#about`, `#projects`, `#contact`). 스크롤·`resize` 때 `requestAnimationFrame`으로 구간 위치를 재서 위 두 함수 사용. 지금 구간 링크: 보드 바탕 + 바다 글자 + `aria-current="true"`. tone `sea`: 바탕 없음·모래 글자 / `sand`: 모래 바탕·바다 글자(글이 메뉴 밑으로 지나가도 가려지게).
- [ ] **Step 6:** `npm run build` → 성공
- [ ] **Step 7: 커밋**

### Task 3: 바다 장면

**Files:**
- Create: `lib/scene.ts`, `lib/scene.test.ts`, `components/SeaScene.tsx`
- Modify: `app/page.tsx`(`#top` 자리를 SeaScene으로), `app/globals.css`(장면 스타일)

**Interfaces:**
- Produces: `type Track = [number, number][]`, `valueAt(track: Track, p: number): number`(구간 사이 직선, 범위 밖은 끝값), `progressOf(sectionTop: number, sectionHeight: number, viewportH: number, y: number): number`(0~1로 자름), `type Scene = { surferX, surferY, surferRot, surferOpacity, waveX, waveOpacity, line1, line2, shoreY: number }`, `sceneAt(p: number): Scene`, `tracks: Record<keyof Scene, Track>`

장면 값(위치는 장면 너비·높이의 %, 기울기는 도):

| 값 | 키프레임 `[p, 값]` |
|---|---|
| surferX | [0,70] [0.3,55] [0.42,52] [0.58,45] [0.72,50] [1,55] |
| surferY | [0,68] [0.3,52] [0.42,50] [0.58,52] [0.72,55] [1,92] |
| surferRot | [0,-30] [0.3,-30] [0.42,-10] [0.58,10] [0.72,-20] [1,-20] |
| surferOpacity | [0,1] [0.36,1] [0.42,0] [0.5,0] [0.58,0.4] [0.66,1] [1,1] |
| waveX | [0,-120] [0.28,-120] [0.42,0] [0.58,130] [1,130] |
| waveOpacity | [0,0] [0.28,0] [0.32,1] [0.55,1] [0.6,0] [1,0] |
| line1 | [0,1] [0.12,1] [0.25,0] [1,0] |
| line2 | [0,0] [0.62,0] [0.72,1] [0.85,1] [0.95,0] [1,0] |
| shoreY | [0,100] [0.8,100] [1,0] |

- [ ] **Step 1: 실패하는 시험** `lib/scene.test.ts`

```ts
import { describe, it, expect } from 'vitest'
import { valueAt, progressOf, sceneAt } from './scene'

describe('valueAt', () => {
  it('키프레임 사이는 직선', () => expect(valueAt([[0, 0], [1, 100]], 0.25)).toBe(25))
  it('범위 밖은 끝값', () => {
    expect(valueAt([[0.2, 5], [1, 9]], 0)).toBe(5)
    expect(valueAt([[0, 5], [0.8, 9]], 1)).toBe(9)
  })
})

describe('progressOf', () => {
  it('구간 시작에서 0, 끝에서 1', () => {
    expect(progressOf(0, 3600, 900, 0)).toBe(0)
    expect(progressOf(0, 3600, 900, 2700)).toBe(1)
    expect(progressOf(0, 3600, 900, 1350)).toBe(0.5)
  })
  it('튕겨서 범위를 벗어나도 0~1', () => {
    expect(progressOf(0, 3600, 900, -80)).toBe(0)
    expect(progressOf(0, 3600, 900, 5000)).toBe(1)
  })
})

describe('sceneAt', () => {
  it('처음: 첫 문장이 보이고 서퍼는 해변 가까이', () => {
    expect(sceneAt(0)).toMatchObject({ line1: 1, line2: 0, surferX: 70, surferY: 68, surferOpacity: 1, waveOpacity: 0, shoreY: 100 })
  })
  it('넘어짐: 서퍼가 사라지고 파도가 덮는다', () => {
    expect(sceneAt(0.45)).toMatchObject({ surferOpacity: 0, waveOpacity: 1 })
  })
  it('다시 일어섬: 둘째 문장과 서퍼가 보인다', () => {
    expect(sceneAt(0.75)).toMatchObject({ line1: 0, line2: 1, surferOpacity: 1 })
  })
  it('끝: 모래가 화면을 다 덮는다', () => expect(sceneAt(1).shoreY).toBe(0))
  it('범위 밖은 처음/끝 모습', () => {
    expect(sceneAt(-0.2)).toEqual(sceneAt(0))
    expect(sceneAt(1.3)).toEqual(sceneAt(1))
  })
})
```

- [ ] **Step 2:** `npm test` → FAIL
- [ ] **Step 3:** `lib/scene.ts` 구현(위 표 그대로 `tracks`에 넣는다)
- [ ] **Step 4:** `npm test` → PASS
- [ ] **Step 5:** `components/SeaScene.tsx`(`'use client'`): `<section id="top">` 높이 400vh(휴대폰은 `svh`), 안에 `position: sticky; top: 0; height: 100vh` 무대. 층: 바다 바탕(바다색, 오른쪽으로 갈수록 바다 투명도가 줄어 모래가 비치는 단색 그라데이션) → 파도(모래색 띠, 위아래로 긴 물결 모양) → 서퍼(보드색 캡슐 약 220×56px, 휴대폰 140×36) → 모래(아래에서 올라오는 모래색 판) → 글자(첫 문장 자리 + 한 줄 소개 자리 / 둘째 문장 자리, 왼쪽 위). 서버 첫 화면은 `sceneAt(0)` 값으로 그린다. 스크롤·`resize` 때 `requestAnimationFrame`으로 `progressOf` → `sceneAt` → 무대에 `--sx --sy --sr --so --wx --wo --l1 --l2 --shore` CSS 변수만 바꾼다. 움직임 줄이기면 구간 높이 100vh, 장면은 `sceneAt(0)`, 둘째 문장은 첫 문장 아래에 보인다. 아래쪽 가운데에 "아래로 스크롤" 안내(line1과 같이 사라짐).
- [ ] **Step 6:** `npm run build` → 성공
- [ ] **Step 7: 커밋**

### Task 4: 1440px·390px 화면 확인과 고치기

- [ ] **Step 1:** `preview_start`로 개발 서버를 열고 1440×900에서 진행률 0, 0.45, 0.75, 1 지점과 About, Projects, Contact를 캡처
- [ ] **Step 2:** 메뉴 3개를 차례로 눌러 주소(`#about` 등)와 노란 표시, 제목이 메뉴에 가려지지 않는지 확인. `/#projects`를 새로 열어 바로 도착하는지 확인. `/projects/abc`가 404인지 확인
- [ ] **Step 3:** 390×844에서 같은 캡처. `document.documentElement.scrollWidth <= innerWidth`, 카드 1열, 메뉴 글자가 겹치지 않는지 확인
- [ ] **Step 4:** 어색한 점을 고치고 `npm test`, `npm run build` 다시 통과
- [ ] **Step 5: 커밋** 후 캡처를 지영님께 보여 드린다(움직임 줄이기는 브라우저에서 흉내 낼 수 없어 코드로만 확인했다고 밝힌다)
