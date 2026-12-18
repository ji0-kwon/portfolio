import type { Project } from '@/lib/projects'

// 카드와 상세 표지에 쓰는 대표 그림 3장.
// screens: 휴대폰 화면을 옅은 바다색 바탕 위에 나란히 / fill: 장면 3컷으로 칸을 꽉 채움
export default function CaseMedia({ project, eager = false }: { project: Project; eager?: boolean }) {
  const images = project.images ?? []
  if (!images.length) return <div className="slot">대표 화면 자리</div>
  return (
    <div className={`media media-${project.imageFit ?? 'screens'}`} role="img" aria-label={project.imageAlt}>
      {images.map(src => (
        <img key={src} src={src} alt="" loading={eager ? 'eager' : 'lazy'} />
      ))}
    </div>
  )
}
