import Header from '@/components/Header'
import About from '@/components/About'
import Projects from '@/components/Projects'
import Contact from '@/components/Contact'

export default function Home() {
  return (
    <>
      <Header />
      <main>
      <section id="top" className="sea">
        <div className="wrap">
          <h1 className="hero-line">첫 문장 자리</h1>
          <p className="hero-sub">한 줄 소개 자리</p>
        </div>
      </section>
      <About />
      <Projects />
      <Contact />
      </main>
    </>
  )
}
