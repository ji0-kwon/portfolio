export default function About() {
  return (
    <section id="about" className="beach" aria-labelledby="about-name">
      <div className="wrap about">
        <img className="about-photo" src="/images/profile.webp" alt="권지영 프로필 사진" width={480} height={480} />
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
