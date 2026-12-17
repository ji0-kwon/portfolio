import Link from 'next/link'
import { notFound } from 'next/navigation'
import { projects, getProject } from '@/lib/projects'

export const dynamicParams = false

export function generateStaticParams() {
  return projects.filter(p => p.ready).map(p => ({ slug: p.slug }))
}

export default async function CasePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const project = getProject(slug)
  if (!project || !project.ready) notFound()

  return (
    <main className="case">
      <div className="wrap">
        <h1 className="case-title">{project.title}</h1>
        {project.label && <p className="card-label small">{project.label}</p>}
        <p className="case-body muted">케이스 내용 자리 (12/18)</p>
        <Link className="back" href="/#projects">← Projects로 돌아가기</Link>
      </div>
    </main>
  )
}
