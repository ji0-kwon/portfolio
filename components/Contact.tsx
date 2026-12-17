export default function Contact() {
  return (
    <section id="contact" className="beach contact" aria-labelledby="contact-title">
      <div className="wrap contact-inner">
        {/* 지영님이 AI로 만든 그림: 보드를 들고 바다를 보는 서퍼 (장식) */}
        <img className="contact-surfer" src="/images/surfer-stand.webp" alt="" width={480} height={1056} loading="lazy" />
        <div className="contact-text">
          <h2 id="contact-title" className="display section-title">Contact me</h2>
          <p className="muted">이메일 · GitHub 자리</p>
        </div>
      </div>
    </section>
  )
}
