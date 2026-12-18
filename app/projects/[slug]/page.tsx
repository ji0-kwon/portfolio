import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import CaseMedia from '@/components/CaseMedia'
import { parseCase, type CaseBlock, type CaseDoc, type CaseSection } from '@/lib/caseContent'
import { projects, getProject, type Project } from '@/lib/projects'

export const dynamicParams = false

export function generateStaticParams() {
  return projects.filter(p => p.ready).map(p => ({ slug: p.slug }))
}

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const project = getProject((await params).slug)
  return project ? { title: project.title, description: project.summary } : {}
}

const MENU = [
  { href: '/#about', label: 'About' },
  { href: '/#projects', label: 'Projects', current: true },
  { href: '/#contact', label: 'Contact' },
]

function CaseHeader() {
  return (
    <header className="header header-sand">
      <Link className="logo" href="/">portfolio</Link>
      <nav aria-label="주요 메뉴">
        <ul className="menu">
          {MENU.map(m => (
            <li key={m.href}>
              <Link href={m.href} aria-current={m.current ? 'true' : undefined}>{m.label}</Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  )
}

const Html = ({ html, className }: { html: string; className?: string }) => (
  <div className={className} dangerouslySetInnerHTML={{ __html: html }} />
)

function Cover({ project, doc }: { project: Project; doc: CaseDoc }) {
  return (
    <header className="case-cover">
      <div className="case-cover-text">
        {doc.en && <p className="small muted">{doc.en}</p>}
        <h1 className="case-title">{doc.title}</h1>
        {project.label && <p className="case-label small">{project.label}</p>}
        <p className="case-tagline">{doc.tagline}</p>
        {doc.introHtml && <Html className="case-intro prose" html={doc.introHtml} />}
        <dl className="case-meta">
          {doc.meta.map(m => (
            <div key={m.label}>
              <dt className="small muted">{m.label}</dt>
              <dd className="small">{m.value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="case-cover-media">
        <CaseMedia project={project} eager />
      </div>
    </header>
  )
}

// B: 글 덩어리 하나와 그 뒤에 오는 그림들을 한 줄(왼쪽 글, 오른쪽 그림)로 묶는다
function rows(blocks: CaseBlock[]) {
  const out: { text: string[]; figures: string[] }[] = []
  for (const b of blocks) {
    if (b.kind === 'text' || !out.length) out.push({ text: [], figures: [] })
    const row = out[out.length - 1]
    if (b.kind === 'text') row.text.push(b.html)
    else row.figures.push(b.html)
  }
  return out
}

function Section({ section, layout }: { section: CaseSection; layout: Project['layout'] }) {
  return (
    <section className="case-section" aria-labelledby={section.id}>
      <h2 id={section.id} className="case-h2">{section.title}</h2>
      {layout === 'split'
        ? rows(section.blocks).map((row, i) => (
            <div key={i} className={row.figures.length ? 'split' : 'split split-text-only'}>
              <Html className="split-text prose" html={row.text.join('')} />
              {row.figures.length > 0 && <Html className="split-media" html={row.figures.join('')} />}
            </div>
          ))
        : section.blocks.map((b, i) => <Html key={i} className={b.kind === 'text' ? 'prose' : 'case-figure'} html={b.html} />)}
    </section>
  )
}

export default async function CasePage({ params }: Props) {
  const { slug } = await params
  const project = getProject(slug)
  if (!project || !project.ready || !project.file) notFound()
  const doc = parseCase(readFileSync(join(process.cwd(), 'content', project.file), 'utf8'))

  return (
    <>
      <CaseHeader />
      <main className={`case case-${project.layout}`}>
        <div className="wrap">
          <Cover project={project} doc={doc} />
          {doc.sections.map(s => (
            <Section key={s.id} section={s} layout={project.layout} />
          ))}
          <Link className="back" href="/#projects">← Projects로 돌아가기</Link>
        </div>
      </main>
    </>
  )
}
