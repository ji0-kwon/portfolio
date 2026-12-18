export type Project = {
  slug: string
  title: string
  summary: string
  label?: string
  ready: boolean
  /** content/ 안의 케이스 글 */
  file?: string
  /** 상세 페이지 모양: article = 글 한 줄기(A), split = 왼쪽 글 + 오른쪽 그림(B) (2026-12-18 지영님 결정) */
  layout?: 'article' | 'split'
  /** 카드와 상세 표지에 쓰는 그림. screens = 휴대폰 화면, fill = 칸을 꽉 채우는 장면 */
  images?: string[]
  imageFit?: 'screens' | 'fill'
  imageAlt?: string
}

// 한 줄 설명은 케이스 글(content/)의 첫 인용문에서 가져왔다
export const projects: Project[] = [
  {
    slug: 'stillspot',
    title: '스틸스팟',
    summary: '작품 속 장소를 한 곳에서',
    ready: true,
    file: '스틸스팟.md',
    layout: 'article',
    images: [
      '/images/cases/stillspot/home-map.webp',
      '/images/cases/stillspot/flow-3.webp',
      '/images/cases/stillspot/flow-4.webp',
    ],
    imageFit: 'screens',
    imageAlt: '스틸스팟 화면 3개: 촬영지 지도, 촬영지 상세, 근처 코스',
  },
  {
    slug: 'lastone',
    title: '라스트원',
    label: '팀 프로젝트 · 영상 파트',
    summary: '오프라인 모바일 추리 게임 영상 제작 시스템 설계',
    ready: true,
    file: '라스트원.md',
    layout: 'split',
    images: [
      '/images/cases/lastone/cover-1.webp',
      '/images/cases/lastone/cover-2.webp',
      '/images/cases/lastone/cover-3.webp',
    ],
    imageFit: 'fill',
    imageAlt: '라스트원 누아르 장면 3컷: 붉은 복도, 밤바다 부두, 떨어지는 컵',
  },
  { slug: 'final', title: '최종 프로젝트', summary: '준비 중', ready: false },
]

export function getProject(slug: string): Project | undefined {
  return projects.find(p => p.slug === slug)
}
