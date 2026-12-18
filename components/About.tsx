export default function About() {
  return (
    <section id="about" className="beach" aria-labelledby="about-name">
      <div className="wrap about">
        <img className="about-photo" src="/images/profile.webp" alt="권지영 프로필 사진" width={480} height={480} />
        <div>
          <h2 id="about-name" className="about-name">권지영 · Product Designer</h2>
          <p className="about-text muted">소개 자리</p>
        </div>
      </div>
    </section>
  )
}
