import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import CaseMedia from '@/components/CaseMedia'
import CaseToc from '@/components/CaseToc'
import ShatterReveal from '@/components/ShatterReveal'
import LoopVideos from '@/components/LoopVideos'
import DragCarousel from '@/components/DragCarousel'
import { caseSteps, parseCase, type CaseDoc, type CaseSection, type CaseStep } from '@/lib/caseContent'
import { drafts, getProject, isDraft, projects, type Project } from '@/lib/projects'

export const dynamicParams = false

export function generateStaticParams() {
  return [...projects, ...drafts].filter(p => p.ready).map(p => ({ slug: p.slug }))
}

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const project = getProject((await params).slug)
  if (!project) return {}
  return {
    title: project.title,
    description: project.summary,
    ...(isDraft(project.slug) && { robots: { index: false, follow: false } }),
  }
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

// 참고 사이트 구조 (2026-12-19 지영님 결정): 돌아가기 → 제목과 큰 한 줄 설명 → 기본 정보 한 줄 → 큰 대표 그림 (요약은 본문 첫 구간)
// 번호 이름표: "02 — 과정" (Norrø 참고)
const Num = ({ step }: { step?: CaseStep }) =>
  step ? (
    <>
      <span className="case-num">{step.num}</span> —{' '}
    </>
  ) : null

function Cover({ project, doc }: { project: Project; doc: CaseDoc }) {
  return (
    <>
      <header className="case-cover">
        <Link className="back back-top small" href="/#projects">← Projects</Link>
        <h1 className="case-title">{doc.title}</h1>
        <p className="case-tagline">{doc.tagline}</p>
        {project.label && <p className="case-label small">{project.label}</p>}
        {/* 기본 정보는 제목 아래 한 줄 (2026-12-19 지영님 요청) */}
        <dl className="case-meta">
          {doc.meta.map(m => (
            <div key={m.label}>
              <dt className="small muted">{m.label}</dt>
              <dd className="small">{m.value}</dd>
            </div>
          ))}
        </dl>
      </header>
      <div className="case-hero">
        <CaseMedia project={project} eager />
      </div>
    </>
  )
}

// 요약(01 배경 · 문제 · 해결): 본문 첫 구간으로, 02 바로 위에 온다. 첫 소제목에 01을 붙인다 (2026-12-19 지영님 요청)
function Summary({ doc, problem }: { doc: CaseDoc; problem?: CaseStep }) {
  const intro = problem
    ? doc.introHtml.replace(`<h3>${problem.title}</h3>`, `<h3><span class="case-num">${problem.num}</span> — ${problem.title}</h3>`)
    : doc.introHtml
  if (!intro && !doc.introFigures.length) return null
  return (
    <section className="case-section case-summary" id={problem?.id} aria-label="요약">
      {intro && <Html className="case-intro prose" html={intro} />}
      {doc.introFigures.map((html, i) => (
        <Html key={i} className="case-figure" html={html} />
      ))}
    </section>
  )
}

// 구간 제목은 작은 회색 이름표, 글은 680px 한 줄기, 그림은 글보다 넓게
function Section({ section, step }: { section: CaseSection; step?: CaseStep }) {
  return (
    <section className={section.title === '링크' ? 'case-section case-links' : 'case-section'} aria-labelledby={section.id}>
      <h2 id={section.id} className="case-h2">
        <Num step={step} />
        {section.title}
      </h2>
      {section.blocks.map((b, i) => (
        <Html key={i} className={b.kind === 'text' ? 'prose' : 'case-figure'} html={b.html} />
      ))}
    </section>
  )
}

export default async function CasePage({ params }: Props) {
  const { slug } = await params
  const project = getProject(slug)
  if (!project || !project.ready || !project.file) notFound()
  const doc = parseCase(readFileSync(join(process.cwd(), 'content', project.file), 'utf8'))
  const steps = caseSteps(doc)
  const stepOf = (id: string) => steps.find(s => s.id === id)

  return (
    <>
      <CaseHeader />
      <main className={project.layout === 'columns' ? 'case case-cols' : 'case'}>
        <div className="wrap">
          <Cover project={project} doc={doc} />
          {/* 본문: PC(1280px 이상)에서는 왼쪽 목차 + 글 줄기 */}
          <div className="case-body">
            <CaseToc steps={steps} />
            <div className="case-main">
              <Summary doc={doc} problem={stepOf('s0')} />
              {doc.sections.map(s => (
                <Section key={s.id} section={s} step={stepOf(s.id)} />
              ))}
              <Link className="back back-bottom" href="/#projects">← Projects로 돌아가기</Link>
            </div>
            {/* 갈라진 그림(.shatter)이 있으면 화면에 들어올 때 조각이 모이게 한다 */}
            <ShatterReveal />
            <LoopVideos />
            <DragCarousel />
          </div>
        </div>
      </main>
    </>
  )
}
