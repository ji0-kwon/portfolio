# 스크롤 장면 모션 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 시안의 살아 있는 바다, 수채화 파도, 물자국, 거품 물결 전환, 두 번째 문구(키워드 옆 뜻)를 지금 사이트 장면에 옮긴다.

**Architecture:**
- 진행률(0~1)을 부드럽게 따라가는 한 개의 애니메이션 루프가 모든 것을 그린다.
  - CSS 변수: 글·서퍼·해변
  - WebGL 캔버스 1개: 바다와 파도
  - 2D 캔버스: 물자국
- 계산(키프레임, 파도 앞선, 덮임, 물자국, 거품 모양)은 `lib/`의 순수 함수로 두고 시험한다.
- 그리기와 연결은 브라우저 화면으로 확인한다.

**Tech Stack:** Next.js 16, React 19, TypeScript, Vitest, WebGL 1, Canvas 2D, sharp(이미지 변환 스크립트).

**Spec:** `docs/superpowers/specs/2026-12-17-sea-motion-design.md`

## Global Constraints
- 색은 `--sea #07264e`, `--sand #ede1ce`, `--board #ffd049` 3개만 쓴다 (그림 속 색 제외).
- 글꼴: 영어 키워드는 Instrument Serif 기울임, 한글은 Pretendard.
- 문구는 지영님이 정한 그대로 쓴다: `Focus.` `Direct.` `Make.` + A안 뜻 3줄.
- 장면 구간 높이는 400vh다.
- 움직임은 `transform`·`opacity`·캔버스로만 한다.
- `prefers-reduced-motion: reduce`이면 장면은 화면 하나로 멈추고, 글 전체를 보여 준다.
- 확인 화면: 1440×900, 390×844 (+ 360×600). 가로 스크롤이 없어야 한다.
- `reference/`, `자료/`는 Git에 올리지 않는다. 브랜치는 지우지 않는다.

## Review Focus
1. **휴대폰 렉:**
   - 390×844에서 쉬는 중에는 1초에 30번 근처로 그려야 한다.
   - 장면을 지나 About 아래로 가면 루프가 멈춰야 한다.
2. **WebGL이 없거나 이미지를 못 불러올 때:** 그림이 멈춘 바다로 보이고, 글은 그대로 읽혀야 한다.
3. **화면 크기가 바뀔 때:** 가로·세로가 4/5를 넘나들면 바다 그림 소스가 바뀐다. 캔버스가 새 그림으로 다시 그려야 한다.
4. **다른 탭에 갔다 돌아올 때:** 시간이 크게 튀어 물자국이 한꺼번에 쏟아지면 안 된다 (프레임 간격 상한).
5. **글 읽힘:**
   - 뜻 문장이 서퍼·파도와 겹치지 않는다.
   - 360px 폭에서도 키워드 옆에 뜻이 3줄 이내로 들어간다.

---

### Task 1: 문구와 서퍼 그림

**Files:**
- Modify: `lib/hero.ts`, `lib/hero.test.ts`
- Modify: `scripts/make-images.mjs`
- Create: `public/images/surfer-ride.webp`, `public/images/surfer-stand.webp`
- Delete: `public/images/wave.webp`

**Interfaces:**
- Produces: `hero.meanings: string[]` (키워드와 같은 순서, 3개)

- [ ] **Step 1: 실패하는 시험.** `hero.test.ts`에 다음 시험을 추가한다.
  - 이름: `'키워드 옆 뜻 (A안)'`
  - 검사: `expect(hero.meanings).toEqual(['사용자가 막히는 곳에 초점을 맞춘다', 'AI를 자유롭게 쓰되 방향과 결과는 내가 통제한다', '처음부터 끝까지 만들어 낸다'])`
- [ ] **Step 2: 시험 실행.** `npx vitest run lib/hero.test.ts`
  - Expected: FAIL (`meanings` undefined)
- [ ] **Step 3: 구현.** `hero.meanings`를 추가한다.
- [ ] **Step 4: 시험 실행.** 같은 명령. Expected: PASS
- [ ] **Step 5: 그림 변환.** `make-images.mjs`를 고친다.
  - 파도 작업을 지운다.
  - `서퍼-서핑중.png → surfer-ride.webp`: trim, 폭 900, q82
  - `서퍼-스탠드.png → surfer-stand.webp`: trim, 폭 480, q82
  - `node scripts/make-images.mjs`를 실행한 뒤 `public/images/wave.webp`를 지운다.
  - Expected: 두 파일이 생기고, 각각 100KB 이하
- [ ] **Step 6: 커밋**

### Task 2: 장면 계산 (키프레임 · 파도 앞선 · 물자국 · 거품 모양)

**Files:**
- Modify: `lib/scene.ts`, `lib/scene.test.ts`
- Create: `lib/motion.ts`, `lib/motion.test.ts`, `lib/wake.ts`, `lib/wake.test.ts`, `lib/foam.ts`, `lib/foam.test.ts`

**Interfaces (Produces):**

`Scene` 키:
- 서퍼 위치·모양: `surferX`, `surferY` (화면 %), `surferRot` (°), `surferScale`
- 서퍼 보이기: `paddle`, `ride` (0~1)
- 파도: `wave` (파도 진행 0~1)
- 글: `first` (이름·소개·스크롤 안내), `keywords`, `meanings`
- 해변: `shoreY` (100 → 0)
- 지운 키: `waveX`, `waveOpacity`, `line1`, `line2`

`lib/motion.ts`:
- `approach(cur, goal, dt, rate = 5): number` → `cur + (goal - cur) * (1 - exp(-dt * rate))`
- `isPhone(width, height, coarse): boolean` → `coarse || min(width, height) < 600`
- `renderScale({ dpr, width, phone }): number`
  - 휴대폰: `min(dpr, 1)`
  - 그 밖: `min(dpr, 1.5, 1800 / width)`
- `frameDue(now, last, busy, phone): boolean` → 아래 중 하나면 true
  - `busy`
  - `!phone`
  - `now - last >= 33`
- `WAVE_DIR = [2 / √5, 1 / √5]`, `WAVE_LENGTH = 0.9` (화면 높이 단위)
- `waveFront(w, aspect): number`
  - `w`=0일 때 `-0.45`
  - `w`=1일 때 `reach(aspect) + WAVE_LENGTH`
  - 그 사이는 직선
  - `reach = aspect * WAVE_DIR[0] + WAVE_DIR[1]`
- `coverage(x, y, front, aspect): number`
  - `x`, `y`는 화면 비율(0~1)
  - `q = x * aspect * WAVE_DIR[0] + y * WAVE_DIR[1]`
  - 결과: `clamp01((front - q + 0.03) / 0.12)`

`lib/wake.ts`:
- `type Drop = { x, y, vx, vy, age, life, size }`
- `wakePower(prev, speed, width, dt)` → `approach(prev, clamp01(speed / (width * 0.12)), dt, 6)`
- `emit(carry, power, dt): { count, carry }`
  - 쌓는 값은 `dt * 60 * power`이고, 정수 부분이 `count`다.
- `stepDrops(drops, dt, max): Drop[]`
  - 움직이고 나이를 더한다.
  - `age >= life`인 것을 지운다.
  - 최근 `max`개만 남긴다.
- `ringStrength(power, hidden)` → `(1 - power) * (1 - hidden)`

`lib/foam.ts`:
- `edgeY(x): number` (x 0~1)
  - 값: `0.1 + (x - 0.5) * 0.16 + sin(x * 9) * 0.028 + sin(x * 23) * 0.012`
  - 해변 층 윗선에서 아래로 떨어진 거리이고, 화면 높이 비율이다.
- `edgeMask(): string`
  - SVG `data:` URI다. `preserveAspectRatio="none"`, viewBox 1000×1000.
  - 물결선 아래를 채운다.
- `foamDots(count, seed = 1): { x, y, r, a }[]`
  - `x`는 0~1이다.
  - `y`는 물결선에서 바다 쪽으로 떨어진 정도다 (0~1).
  - `y = d³`으로 정해서, 물결선 가까이에 빽빽하다.
  - 같은 `seed`면 같은 결과가 나온다.

- [ ] **Step 1: 실패하는 시험들.**

`scene.test.ts`:
- 처음: `sceneAt(0)` 확인
  - 포함: `{ first: 1, keywords: 1, meanings: 0, paddle: 1, ride: 0, wave: 0, shoreY: 100 }`
- 파도 중: `sceneAt(0.35)` 확인
  - `keywords` 0
  - `wave`는 0과 1 사이
- 두 번째 문구: `sceneAt(0.68)` 확인
  - 포함: `{ first: 0, keywords: 1, meanings: 1, ride: 1, wave: 1 }`
- 끝: `sceneAt(1)` 확인
  - 포함: `{ shoreY: 0, meanings: 0 }`
- 기존 `seaEdge` 시험은 그대로 통과해야 한다 (`shoreY` 0.8→1 직선 유지).

`motion.test.ts`:
- `approach`
  - `dt` 0이면 그대로다.
  - 큰 `dt`면 목표에 수렴한다.
  - 목표를 넘지 않는다.
- `renderScale`
  - 휴대폰 dpr 3 → 1
  - PC dpr 2, 폭 1440 → 1.25
  - PC dpr 1 → 1
- `frameDue`
  - 휴대폰, 쉬는 중, 20ms → false
  - 휴대폰, 쉬는 중, 40ms → true
  - 휴대폰, 스크롤 중 → true
  - PC → true
- `waveFront`
  - `(0, 1.6)` → -0.45
  - `(1, 1.6)` → `1.6 * 2/√5 + 1/√5 + 0.9`
- `coverage`
  - 앞선이 서퍼 한참 앞이면 0
  - 지나간 뒤면 1

`wake.test.ts` — **멈추면 물자국이 생기지 않는다**:
- `wakePower(0, 0, 1440, 0.016)`은 0이다.
- `emit(0, 0, 0.016).count`는 0이다.

`wake.test.ts` — 그 밖:
- 움직이면 `emit(0.5, 1, 0.016).count` ≥ 1
- `stepDrops`
  - 수명이 지난 점은 사라진다.
  - `max` 상한을 지킨다.

`foam.test.ts`:
- `edgeY`는 0~1 전체에서 0~0.2 안에 있다.
- `edgeMask()`는 `data:image/svg+xml`로 시작한다.
- `foamDots(800)`
  - 물결선 가까이(y<0.25)에 있는 점이 먼 곳(y>0.75)의 3배 이상이다.
  - 같은 seed면 같은 결과가 나온다.

- [ ] **Step 2: 시험 실행.** `npm test`
  - Expected: 새 시험들 FAIL (함수 없음 / 키 없음)
- [ ] **Step 3: 구현.**
  - `scene.ts`의 키프레임은 spec의 흐름 표를 따른다.
  - 서퍼 경로: 시작 (70, 68) → 파도 직전 (55, 54) → 서서 타기 등장 (40, 62) → (62, 72)
  - `surferScale`: 덮일 때 0.8
- [ ] **Step 4: 시험 실행.** `npm test`. Expected: 전부 PASS
- [ ] **Step 5: 커밋**

### Task 3: 바다·파도 그리기와 장면 연결

**Files:**
- Create: `lib/seaGl.ts`
- Modify: `components/SeaScene.tsx`, `app/globals.css`

**Interfaces:**
- Consumes: Task 1 `hero.meanings`; Task 2의 `sceneAt`, `approach`, `isPhone`, `renderScale`, `frameDue`, `waveFront`, `coverage`
- Produces:
  - `createSea(canvas): SeaGl | null` — WebGL이 없으면 `null`
  - `SeaGl`:
    - `setImage(img: HTMLImageElement): void`
    - `resize(w, h): void`
    - `draw({ time, front, zoom, pos: [x, y] }): void`
    - `dispose(): void`

- [ ] **Step 1: 셰이더 구현 (`lib/seaGl.ts`).** 한 번 그릴 때 순서대로 계산한다.
  - **바다:**
    - 그림을 `object-fit: cover`처럼 맞춘다 (`pos` = object-position, `zoom`).
    - 시안 tide 셰이더처럼 해변 쪽일수록 크게 일렁이게 한다. 모래는 거의 움직이지 않는다.
  - **파도:** 화면 높이 단위 좌표, 방향 `WAVE_DIR`. 앞선 = `front` + 둥근 물결 굴곡.
    - 뒤로 4겹의 색 층: 바다 그림 색에 남색 → 밝은 파랑을 섞어 종이 질감이 남게 한다.
    - 각 층 가장자리에 반짝이는 점선
    - 앞선: 두께가 고르지 않은 흰 거품 선
    - 앞쪽 0~0.07에 격자 무작위 물방울
    - 뒤쪽 45% 이후: 성긴 거품 무늬가 바다에 섞이며 사라진다
    - 그림자는 넣지 않는다.
  - 파도가 화면에 없을 때(`front`가 범위 밖)는 파도 계산을 건너뛴다.
- [ ] **Step 2: 장면 연결 (`SeaScene.tsx`).**
  - **루프:**
    - 장면이 화면에 보이고(IntersectionObserver) 탭이 보일 때만 돈다.
    - 프레임 간격 상한은 0.05초다.
    - 진행률은 `approach`로 따라간다. 움직임 줄이기면 바로 맞춘다.
  - **CSS 변수:** `--sx --sy --sr --ss --pa --ri --l1 --kw --mn --shore`
    - 엎드린 서퍼는 `paddle × (1 - coverage)`로 보이고, 쉬는 동안 살짝 출렁인다.
  - **캔버스:**
    - 바다 `<img>`의 `currentSrc`가 불러와지면 텍스처로 쓰고, 소스가 바뀌면 다시 올린다.
    - 첫 그림을 그린 뒤 `.stage`에 `gl-on` 클래스를 붙여 바다 `<img>`를 숨긴다.
    - `shoreY < 1`(해변이 다 덮음)이면 그리지 않는다.
  - **글:**
    - 키워드 줄은 `<h1>` 안에서 한 줄씩 `[키워드][뜻]` 격자로 둔다.
    - 키워드 칸 폭은 고정해서 뜻이 세로로 줄 맞게 한다.
    - 이름·소개·스크롤 안내는 `--l1`, 키워드는 `--kw`, 뜻은 `--mn`으로 보인다.
    - 둘째 문장 자리(`line2`)와 `.wave` 규칙은 지운다.
- [ ] **Step 3: 확인.** `npm test && npm run build`가 통과해야 한다. 그다음 브라우저 1440×900에서 진행률 0, 0.3, 0.45, 0.68을 캡처한다.
  - Expected:
    - 바다가 일렁인다 (두 시점 캡처가 다르다).
    - 파도의 색 층, 흰 거품 선, 물방울이 보인다.
    - 0.68에 뜻 3줄이 키워드 옆에 있다.
- [ ] **Step 4: 커밋**

### Task 4: 물자국 · 거품 물결 전환 · Contact 서퍼 · 움직임 줄이기

**Files:**
- Modify: `components/SeaScene.tsx`, `components/Contact.tsx`, `app/globals.css`

**Interfaces:**
- Consumes: Task 2의 `wakePower`, `emit`, `stepDrops`, `ringStrength`, `edgeMask`, `foamDots`, `edgeY`

- [ ] **Step 1: 물자국.**
  - 2D 캔버스에 그린다 (휴대폰 1배, PC 최대 2배).
  - 서퍼 화면 속도로 `wakePower`를 구하고, 보드 꼬리에서 점을 뿌린다.
  - 점 상한: 휴대폰 120, PC 300
  - 쉬는 동안은 `ringStrength`만큼 물결 고리 3개를 그린다.
  - 그릴 것이 없으면 한 번 지운 뒤 더 그리지 않는다.
- [ ] **Step 2: 거품 물결 전환.**
  - `.shore-move`(이동)를 만들고, 그 안에 `.shore`(물결 마스크)와 `canvas.foam`(마스크 밖)을 둔다.
  - `.shore`에 `edgeMask()`를 마스크로 쓴다.
  - 거품 캔버스는 크기가 바뀔 때만 `foamDots`로 그린다 (휴대폰 500개, PC 1400개).
  - 거품은 CSS로 좌우로 살짝 흔들린다 (움직임 줄이기면 멈춤).
- [ ] **Step 3: Contact.**
  - `surfer-stand.webp`를 장식 그림(`alt=""`)으로 제목 옆에 둔다. 휴대폰에서는 제목 아래 작게 둔다.
- [ ] **Step 4: 움직임 줄이기.**
  - 루프를 돌리지 않는다. 캔버스는 숨기고 바다 `<img>`를 보인다.
  - 이름·키워드+뜻·소개를 함께 보인다.
  - 서퍼는 엎드린 그림만 보인다.
- [ ] **Step 5: 확인.** `npm test && npm run build`가 통과해야 한다. 그다음 브라우저에서 확인한다.
  - 스크롤 중에만 물자국이 생긴다 (멈추고 2초 뒤 점 0개).
  - 0.9에서 물결선과 거품이 보인다.
  - Contact 서퍼가 보인다.
- [ ] **Step 6: 커밋**

### Task 5: 화면 확인과 다듬기

**Files:** 필요한 곳만 고친다 (주로 `app/globals.css`, `lib/scene.ts` 값).

- [ ] **Step 1: 캡처.** 1440×900, 390×844, 360×600에서 진행률 0 / 0.35 / 0.68 / 0.9 / 1을 캡처한다.
  - 확인할 것:
    - 뜻이 서퍼·파도와 겹치지 않는다.
    - 가로 스크롤이 없다.
    - 메뉴 색이 모래에서 바뀐다.
- [ ] **Step 2: 그리기 횟수 측정.** 390×844, 쉬는 중에 바다 캔버스가 1초에 몇 번 그려지는지 센다.
  - Expected: 25~35
  - 장면 아래(About)로 가면 0이어야 한다.
- [ ] **Step 3: 고치기.** 어색한 점을 고친 뒤 `npm test && npm run build`를 다시 돌리고 커밋한다.
