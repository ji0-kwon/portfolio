/** 사진은 세로 3:4(cover). PC는 240×320, 휴대폰은 폭을 꽉 채운다 */
export default function About() {
  return (
    <section id="about" className="beach about-section" aria-labelledby="about-name">
      <div className="wrap about">
        {/* 휴대폰은 폭을 꽉 채우므로 큰 파일(profile-lg)을 받는다. 파일 만들기: node scripts/make-profile.mjs */}
        <img
          className="about-photo"
          src="/images/profile.webp"
          srcSet="/images/profile.webp 480w, /images/profile-lg.webp 1050w"
          sizes="(max-width: 720px) min(calc(100vw - 40px), 480px), 240px"
          alt="권지영 프로필 사진"
          width={480}
          height={640}
        />
        <div>
          <h2 id="about-name" className="about-name">권지영 · Product Designer</h2>
          <p className="about-text muted">
            사용자의 행동을 관찰해 진짜 문제를 정의하는 프로덕트 디자이너, 권지영입니다.
          </p>
          <p className="about-text muted">
            AI의 흐름에 휩쓸리지 않고 저만의 기준을 세워 업무에 효율적으로 활용합니다. 떠올린 아이디어는 말로 끝내지 않고, 실제로 작동하는 서비스까지 구현해 냅니다.
          </p>
        </div>
      </div>
    </section>
  )
}
