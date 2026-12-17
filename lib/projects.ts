export type Project = {
  slug: string
  title: string
  summary: string
  label?: string
  ready: boolean
}

export const projects: Project[] = [
  { slug: 'stillspot', title: '스틸스팟', summary: '해결한 문제 한 줄 자리', ready: true },
  { slug: 'lastone', title: '라스트원', label: '팀 프로젝트 · 영상 파트', summary: '해결한 문제 한 줄 자리', ready: true },
  { slug: 'final', title: '최종 프로젝트', summary: '준비 중', ready: false },
]

export function getProject(slug: string): Project | undefined {
  return projects.find(p => p.slug === slug)
}
