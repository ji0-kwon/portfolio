import { describe, expect, it } from 'vitest'
import { CONTACTS } from './contact'

describe('연락처', () => {
  it('이메일과 GitHub 두 개만 쓴다 (CLAUDE.md: 연락처는 이메일과 GitHub만)', () => {
    expect(CONTACTS.map((c) => c.kind)).toEqual(['email', 'github'])
  })

  it('이메일은 주소를 글자 그대로 보여 주고, 누르면 메일 앱이 열린다', () => {
    const email = CONTACTS[0]
    expect(email.label).toBe('kwonji1238@gmail.com')
    expect(email.href).toBe('mailto:kwonji1238@gmail.com')
    expect(email.external).toBe(false)
  })

  it('GitHub는 프로필로 새 창에서 열린다', () => {
    const github = CONTACTS[1]
    expect(github.label).toBe('GitHub')
    expect(github.href).toBe('https://github.com/ji0-kwon')
    expect(github.external).toBe(true)
  })
})
