export type Project = {
  slug: string
  title: string
  summary: string
  label?: string
  ready: boolean
  /** content/ 안의 케이스 글 */
  file?: string
  /** 카드와 상세 표지에 쓰는 그림. screens = 휴대폰 화면, fill = 칸을 꽉 채우는 장면 */
  images?: string[]
  imageFit?: 'screens' | 'fill'
  imageAlt?: string
  /** 카드 썸네일만 따로 쓸 때: 휴대폰 화면 한 장을 크게 키워 가운데에 두고 위쪽 절반만 보여 준다. 상세 표지는 images 그대로 */
  thumb?: { src: string; alt: string }
  /** 상세 배치. columns = 왼쪽 제목 | 오른쪽 글 (Unseen 참고 시안 2026-12-19, 라스트원 최종 2026-12-20) */
  layout?: 'columns'
}

// 한 줄 설명은 케이스 글(content/)의 첫 인용문에서 가져왔다
export const projects: Project[] = [
  // 순서: LASTONE → Steply → 스틸스팟 (2026-12-22 지영님 요청: 라스트원과 스틸스팟 자리 바꿈)
  {
    slug: 'lastone',
    // 카드 제목은 영어로 (2026-12-22 지영님 요청). 케이스 글 제목(LASTONE)과 같게
    title: 'LASTONE',
    label: '팀 프로젝트 · 영상 파트',
    summary: '오프라인 모바일 추리 게임 영상 제작 시스템 설계',
    ready: true,
    file: '라스트원.md',
    // 뼈대를 적용한 시안(라스트원2)을 최종으로 삼음 (2026-12-20 지영님 결정)
    layout: 'columns',
    images: [
      '/images/cases/lastone/cover-1.webp',
      '/images/cases/lastone/cover-2.webp',
      '/images/cases/lastone/cover-3.webp',
    ],
    imageFit: 'fill',
    imageAlt: '라스트원 누아르 장면 3컷: 붉은 복도, 밤바다 부두, 떨어지는 컵',
  },
  {
    slug: 'steply',
    title: 'Steply',
    label: '개인 프로젝트',
    summary: '학교 밖 청소년이 혼자 먼저 찾아보는 지원제도 길잡이',
    ready: true,
    file: 'Steply.md',
    // 라스트원과 같은 배치: 왼쪽 제목 | 오른쪽 글
    layout: 'columns',
    images: [
      '/images/cases/steply/home.webp',
      '/images/cases/steply/list.webp',
      '/images/cases/steply/detail.webp',
    ],
    imageFit: 'screens',
    imageAlt: 'Steply 휴대폰 화면 3장: 첫 화면, 맞는 제도 목록, 제도 상세',
    // 카드 썸네일은 홈 화면 한 장만 확대해 위쪽 절반, 가운데 정렬 (2026-12-22 지영님 요청)
    thumb: { src: '/images/cases/steply/home.webp', alt: 'Steply 첫 화면' },
  },
  // 스틸스팟을 다시 엶 (2026-12-22 지영님 결정: 사진 출처 문제없음, 카드 4칸, 옆으로 넘기기).
  {
    slug: 'stillspot',
    title: '스틸스팟',
    label: '개인 프로젝트',
    summary: '작품 속 장소를 한 곳에서',
    ready: true,
    file: '스틸스팟.md',
    // Steply·라스트원과 같은 배치: 왼쪽 제목 | 오른쪽 글
    layout: 'columns',
    images: [
      '/images/cases/stillspot/home-map.webp',
      '/images/cases/stillspot/flow-3.webp',
      '/images/cases/stillspot/flow-4.webp',
    ],
    imageFit: 'screens',
    imageAlt: '스틸스팟 휴대폰 화면 3장: 지도 홈, 촬영지 상세, 근처 코스',
  },
  { slug: 'final', title: '최종 프로젝트', summary: '준비 중', ready: false },
]

// 홈 카드에 나오지 않고 주소로만 여는 시안 (검색에도 안 잡히게 한다)
// 지금은 없음: 라스트원2 시안은 2026-12-20 최종 라스트원이 됨
export const drafts: Project[] = []

export function getProject(slug: string): Project | undefined {
  return [...projects, ...drafts].find(p => p.slug === slug)
}

export const isDraft = (slug: string) => drafts.some(p => p.slug === slug)
