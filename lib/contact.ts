// 연락처는 이메일과 GitHub만 쓴다 (CLAUDE.md). Contact 구간에 한 줄로 보인다 (2026-12-19 지영님 선택 C안)
export type Contact = {
  kind: 'email' | 'github'
  label: string
  href: string
  // 새 창에서 열지 (메일 앱은 그 자리에서 열린다)
  external: boolean
}

export const CONTACTS: Contact[] = [
  { kind: 'email', label: 'kwonji1238@gmail.com', href: 'mailto:kwonji1238@gmail.com', external: false },
  { kind: 'github', label: 'GitHub', href: 'https://github.com/ji0-kwon', external: true },
]
