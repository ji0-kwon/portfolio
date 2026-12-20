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
  /** 상세 배치. columns = 왼쪽 제목 | 오른쪽 글 (Unseen 참고 시안 2026-12-19, 라스트원 최종 2026-12-20) */
  layout?: 'columns'
}

// 한 줄 설명은 케이스 글(content/)의 첫 인용문에서 가져왔다
export const projects: Project[] = [
  // 1차 프로젝트: 화면 속 작은 장소 사진의 출처를 확인할 때까지 비워 둔다 (2026-12-18 지영님 결정).
  // 다시 열 때: ready: true, 한 줄 설명 '작품 속 장소를 한 곳에서', 카드 그림 3장(home-map, flow-3, flow-4)
  {
    slug: 'stillspot',
    title: '스틸스팟',
    summary: '준비 중',
    ready: false,
    file: '스틸스팟.md',
  },
  {
    slug: 'lastone',
    title: '라스트원',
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
  { slug: 'final', title: '최종 프로젝트', summary: '준비 중', ready: false },
]

// 홈 카드에 나오지 않고 주소로만 여는 시안 (검색에도 안 잡히게 한다)
// 지금은 없음: 라스트원2 시안은 2026-12-20 최종 라스트원이 됨
export const drafts: Project[] = []

export function getProject(slug: string): Project | undefined {
  return [...projects, ...drafts].find(p => p.slug === slug)
}

export const isDraft = (slug: string) => drafts.some(p => p.slug === slug)
