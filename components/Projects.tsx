import Link from 'next/link'
import { projects, type Project } from '@/lib/projects'

function CardBody({ project }: { project: Project }) {
  return (
    <>
      <div className="slot">대표 화면 자리</div>
      <h3 className="card-title">{project.title}</h3>
      {project.label && <p className="card-label small">{project.label}</p>}
      <p className="card-summary muted">{project.summary}</p>
    </>
  )
}

export default function Projects() {
  return (
    <section id="projects" className="beach" aria-labelledby="projects-title">
      <div className="wrap">
        <h2 id="projects-title" className="display section-title">Projects</h2>
        <ul className="cards">
          {projects.map(project => (
            <li key={project.slug}>
              {project.ready ? (
                <Link className="card" href={`/projects/${project.slug}`}>
                  <CardBody project={project} />
                </Link>
              ) : (
                <div className="card">
                  <CardBody project={project} />
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
