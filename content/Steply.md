# Steply

> 학교 밖 청소년이 혼자 먼저 찾아보는 지원제도 길잡이

## 기본 정보

| 항목 | 내용 |
|---|---|
| 기간 | 2026.11 (7일) |
| 형태 | 개인 프로젝트  |
| 내 역할 | 기획·디자인·개발: AI를 활용해 제작 |
| 도구 | Claude(디자인 자료), Higgsfield(캐릭터), Claude Code, Supabase, 복지로 공공데이터 API |

<!-- 대표 그림은 표지에서 화면 폭 가득 나온다 (lib/projects.ts images, screens): /images/cases/steply/home.webp, list.webp, detail.webp -->

## 문제

> 낯선 어른을 만나기 전에, 혼자 할 수 있는 첫 단계가 필요했습니다.

### 배경
자퇴한 지 얼마 안 된 만 14\~24세 학교 밖 청소년은 꿈드림 같은 제도가 있다는 건 대체로 압니다. 하지만 센터에 가면 낯선 어른에게 내 사정을 설명해야 해서 발걸음이 무겁고, 혼자 찾아볼 믿을 만한 길잡이도 없습니다.
Steply는 이런 청소년이 혼자 막막한 밤에 폰으로, 낯선 어른을 만나기 전에 나에게 맞는 공식 지원제도를 알아보는 서비스입니다.

### 해결
나이(14\~15 / 16\~18 / 19\~24세)와 지금 하고 싶은 것(검정고시 / 일·알바 / 진로 찾기 / 쉬며 마음 돌보기)을 고르면 맞는 공식 제도를 보여 줍니다. 제도 아래에는 예시 경험담을 두어 긴장을 풀어 주고, 마음에 드는 제도는 저장해 "내 목록"에서 모아 봅니다.

<figure class="wide"><div class="row"><div><img src="/images/cases/steply/list-pc.webp" alt="PC 화면의 맞는 제도 목록: 만 16~18세와 검정고시 준비를 고르면 제도 카드 2개와 예시 경험담이 나온다" width="1600" height="1000" loading="lazy"><span>만 16~18세 · 검정고시 준비를 골랐을 때</span></div></div></figure>

## 컨셉

> 혼자서도 사회에 나갈 수 있도록 다정하게 대해주며 외로운 싸움을 견뎌낼 수 있게

아이가 "도움받는 사람"이 아니라 "다음 걸음을 고르는 사람"으로 느끼도록 말을 걸었습니다. 첫 화면은 "지금 가장 궁금한 게 뭐야?"로 시작하고, 존댓말에 부드러운 반말을 섞습니다. "문제", "부적응" 같은 평가하는 말은 쓰지 않고, 오류 화면에도 "다시 해볼까?"처럼 다음 행동을 함께 알려 줍니다. 캐릭터는 첫 화면·빈 화면·오류·대기에서만 한 화면에 한 마리씩 나와 곁을 지킵니다.

<figure class="shots"><div class="row"><div><img src="/images/cases/steply/char-default.webp" alt="두 팔을 벌리고 웃는 보라색 털실 구름 캐릭터" width="480" height="480" loading="lazy"><span>기본 · 첫 화면</span></div><div><img src="/images/cases/steply/char-happy.webp" alt="두 팔을 들고 활짝 웃는 구름 캐릭터와 반짝이" width="480" height="480" loading="lazy"><span>기쁨 · 완료</span></div><div><img src="/images/cases/steply/char-thinking.webp" alt="턱에 손을 대고 생각하는 구름 캐릭터와 물음표" width="480" height="480" loading="lazy"><span>생각 · 불러오는 중</span></div></div><div class="row"><div><img src="/images/cases/steply/char-encouraging.webp" alt="노란 깃발을 들고 엄지를 세운 구름 캐릭터" width="480" height="480" loading="lazy"><span>응원 · 불러오기 실패</span></div><div><img src="/images/cases/steply/char-surprised.webp" alt="두 손을 볼에 대고 놀란 구름 캐릭터와 느낌표" width="480" height="480" loading="lazy"><span>놀람 · 없는 페이지</span></div><div><img src="/images/cases/steply/char-sleepy.webp" alt="눈을 비비며 조는 구름 캐릭터와 Z 글자" width="480" height="480" loading="lazy"><span>졸림</span></div></div></figure>

<figure class="wide"><div class="row"><div><img src="/images/cases/steply/char-sheet.webp" alt="구름 캐릭터를 앞, 옆, 뒤에서 본 모습 다섯 개" width="1200" height="896" loading="lazy"><span>캐릭터 시트 · 앞, 옆, 뒤</span></div></div></figure>

## 과정

> 무엇을 보여 줄지는 사람이 고르고, 공공데이터가 멈춰도 제도가 보이게 고쳤습니다.

### 과정 1. 보여 줄 제도는 사람이 골랐습니다
복지로 "중앙부처복지서비스" API는 학교 밖 청소년 전용이 아니라 중앙부처 복지서비스 전체를 담고 있습니다. 검색 결과를 그대로 보여 주면 상관없는 제도가 섞입니다.
그래서 시험 호출 결과를 보고 학교 밖 청소년에게 맞는 제도 9개만 골라 허용 목록을 만들고, 제도마다 맞는 나이대와 하고 싶은 것을 붙였습니다. 제도 이름·대상·지원 내용·신청 방법은 복사해 두지 않고 API에서 그대로 읽어 옵니다. 사실 정보는 바꾸지 않고 최신으로 보여 주기 위해서입니다.

| 방식 | 좋은 점 | 아쉬운 점 | 결정 |
|---|---|---|---|
| 검색 결과를 그대로 보여 주기 | 가장 단순함 | 상관없는 제도가 섞임 | 제외 |
| 제도를 직접 입력해 두기 | API가 필요 없음 | 내용이 낡음 | 제외 |
| 공공데이터를 내 DB에 복사하기 | API가 멈춰도 빠름 | 맞춰 두는 작업이 늘어남 | 다음에 |
| **사람이 고른 제도만 API에서 불러오기** | 최신이고, 상관없는 제도가 없음 | 직접 골라야 함 | **선택** |

### 과정 2. 공공데이터가 멈춰도 제도가 보이게 고쳤습니다
배포 후 제도 목록이 가끔 "지금은 제도를 불러오지 못했어요"로 끝났습니다. 실행 기록을 보고 원인을 두 가지로 좁혔습니다.
- 복지로 API가 가끔 8초 넘게 응답을 멈췄습니다. 평소에는 1초 안팎에 성공합니다.
- 인증키는 하루 100번까지만 부를 수 있는데, 시험과 조사로 그 한도를 다 썼습니다.

| 나온 문제 | 고친 것 |
|---|---|
| 가끔 8초 넘게 멈춤 | 5초만 기다리고, 실패하면 0.8초·2초 쉬었다가 최대 3번 다시 시도 |
| 하루 100번 한도 | 제도 정보를 하루 동안 보관해, 제도마다 하루 한 번만 부름 |
| 한도를 넘은 뒤에도 다시 시도함 | 다시 시도는 한도만 더 쓰므로 바로 멈추고 안내 |
| 한 화면에서 한꺼번에 부름 | 동시에 2개씩만 불러옴 |
| 시험하다 한도를 또 씀 | 시험할 때는 진짜 복지로 대신 가짜 서버를 부름 |

## 결과

> 두 가지만 고르면 맞는 공식 제도에 닿는 서비스를 완성했습니다.

<figure class="shots scroll"><div class="row"><div><img src="/images/cases/steply/home.webp" alt="첫 화면: 구름 캐릭터, '지금 가장 궁금한 게 뭐야?', 나이대와 하고 싶은 것 버튼" width="720" height="1558" loading="lazy"><span>01 첫 화면</span></div><div><img src="/images/cases/steply/list.webp" alt="맞는 제도 목록: 학교 밖 청소년 지원, 청소년특별지원 카드와 정보를 불러온 날짜" width="720" height="1558" loading="lazy"><span>02 맞는 제도 목록</span></div><div><img src="/images/cases/steply/detail.webp" alt="제도 상세: 학교 밖 청소년 지원 설명, 공식 사이트 바로가기 버튼, 누구를 위한 제도인지" width="720" height="1558" loading="lazy"><span>03 제도 상세</span></div><div><img src="/images/cases/steply/saved.webp" alt="내 목록: 저장한 제도 카드 2개에 저장됨 표시" width="720" height="1558" loading="lazy"><span>04 내 목록</span></div><div><img src="/images/cases/steply/signup.webp" alt="가입하기: 이메일과 비밀번호 입력 칸, 만 14세 이상이에요 확인 칸" width="720" height="1558" loading="lazy"><span>05 가입</span></div></div><figcaption>제도 정보 출처: 복지로 공공데이터(한국사회보장정보원)</figcaption></figure>

<figure class="stats"><dl><div><dt>맞는 제도까지 고르는 횟수</dt><dd>2번</dd></div><div><dt>사람이 고른 공식 제도</dt><dd>9개</dd></div><div><dt>제도마다 복지로를 부르는 횟수</dt><dd>하루 1번</dd></div><div><dt>가입할 때 받는 정보 (이메일, 비밀번호)</dt><dd>2가지</dd></div></dl><figcaption>나이 3구간 × 하고 싶은 것 4가지</figcaption></figure>

**하고 싶은 것별 제도 수**

| 검정고시 | 일·알바 | 진로 찾기 | 쉬며 마음 돌보기 |
|---|---|---|---|
| 2 | 3 | 3 | 7 |

14\~15세는 일·알바와 진로 찾기에서 1개씩만 나옵니다. 나머지 제도가 16세부터이기 때문입니다.

**사용자 반응:** 아직 측정하지 못함. 4차에서 확인 예정

## 배운 점

> 외부 데이터를 가져다 쓰는 서비스는, 데이터가 멈출 때를 먼저 설계해야 합니다.

- 복지로 API는 평소 1초 안에 답했습니다. 하지만 배포한 뒤에야 가끔 8초 넘게 멈추고, 하루 100번까지만 부를 수 있다는 걸 알았습니다. 그사이 제도 목록이 "불러오지 못했어요"로 끝나는 일이 생겼습니다.
- 받은 제도 정보를 하루 동안 보관해, 사용자 수와 상관없이 제도마다 하루 한 번만 부르도록 바꿨습니다.
- **다음에 할 일:** 받아 온 제도 정보를 Steply에 직접 저장해, 복지로가 멈춰도 마지막으로 받은 정보를 보여 주는 구조로 바꾸기

## 링크

- [서비스](https://steply-seven.vercel.app)
- [GitHub](https://github.com/ji0-kwon/steply)
