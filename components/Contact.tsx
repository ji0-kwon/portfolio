import { CONTACTS } from '@/lib/contact'

export default function Contact() {
  return (
    <section id="contact" className="beach contact" aria-labelledby="contact-title">
      <div className="wrap contact-inner">
        <div className="contact-head">
          {/* 지영님이 AI로 만든 그림: 보드를 들고 바다를 보는 서퍼 (장식, 제목 옆에 작게) */}
          <img className="contact-surfer" src="/images/surfer-stand.webp" alt="" width={480} height={1051} loading="lazy" />
          <h2 id="contact-title" className="display section-title">Contact me</h2>
        </div>
        {/* 이메일 · GitHub를 한 줄로 (2026-12-19 지영님 선택 C안) */}
        <p className="contact-links">
          {CONTACTS.map((c, i) => (
            <span key={c.kind}>
              {i > 0 && (
                <span className="contact-dot" aria-hidden="true">
                  ·
                </span>
              )}
              <a
                href={c.href}
                {...(c.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              >
                {c.label}
                {c.external && (
                  <>
                    <span aria-hidden="true"> ↗</span>
                    <span className="sr-only"> (새 창)</span>
                  </>
                )}
              </a>
            </span>
          ))}
        </p>
      </div>
      {/* 장면 끝의 해변 그림을 위아래로 뒤집어, 모래사장에서 바다로 이어지며 페이지가 끝난다 */}
      <div className="contact-sea" aria-hidden="true">
        <picture>
          <source media="(max-aspect-ratio: 4/5)" srcSet="/images/shore-phone.webp" />
          <img src="/images/shore.webp" alt="" loading="lazy" />
        </picture>
      </div>
    </section>
  )
}
