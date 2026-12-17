import Header from '@/components/Header'
import SeaScene from '@/components/SeaScene'
import About from '@/components/About'
import Projects from '@/components/Projects'
import Contact from '@/components/Contact'

export default function Home() {
  return (
    <>
      <Header />
      <main>
        <SeaScene />
        <About />
        <Projects />
        <Contact />
      </main>
    </>
  )
}
