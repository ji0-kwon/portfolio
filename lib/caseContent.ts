import { Marked, type Token, type Tokens } from 'marked'

// content/*.md 케이스 글을 상세 페이지에 쓸 조각으로 나눈다.
// 글은 지영님이 쓴 초안 그대로 두고, 그림은 글 안에 <figure> 한 덩어리(빈 줄 없이)로 넣는다.

export type CaseMeta = { label: string; value: string }
export type CaseBlock = { kind: 'text' | 'figure'; html: string }
export type CaseSection = { id: string; title: string; blocks: CaseBlock[] }
export type CaseDoc = {
  title: string
  en?: string
  tagline: string
  /** 첫 구간 앞의 글: 표지 아래 요약(문제·해결) */
  introHtml: string
  /** 첫 구간 앞의 그림: 요약 아래에 넓게 */
  introFigures: string[]
  meta: CaseMeta[]
  sections: CaseSection[]
}

const attr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;')

const md = new Marked({ gfm: true })
md.use({
  renderer: {
    // 밖으로 나가는 주소는 새 탭에서 연다
    link({ href, title, tokens }) {
      const text = this.parser.parseInline(tokens)
      const t = title ? ` title="${attr(title)}"` : ''
      const out = /^https?:\/\//.test(href) ? ' target="_blank" rel="noopener noreferrer"' : ''
      return `<a href="${attr(href)}"${t}${out}>${text}</a>`
    },
  },
})

function render(tokens: Token[]): string {
  // 표는 휴대폰에서 옆으로 밀 수 있게 감싼다
  return md
    .parser(tokens)
    .replace(/<table>/g, '<div class="table-wrap"><table>')
    .replace(/<\/table>/g, '</table></div>')
}

const isFigure = (t: Token) => t.type === 'html' && t.raw.trim().startsWith('<figure')

export function parseCase(src: string): CaseDoc {
  const doc: CaseDoc = { title: '', tagline: '', introHtml: '', introFigures: [], meta: [], sections: [] }
  const intro: Token[] = []
  let section: CaseSection | null = null
  let text: Token[] = []
  let inMeta = false

  const flush = () => {
    if (section && text.length) section.blocks.push({ kind: 'text', html: render(text) })
    text = []
  }

  for (const token of md.lexer(src)) {
    if (token.type === 'space' || token.type === 'hr') continue

    if (token.type === 'heading' && token.depth === 1) {
      const m = token.text.match(/^(.*?)\s*\((.+)\)\s*$/)
      doc.title = m ? m[1] : token.text
      if (m) doc.en = m[2]
      continue
    }

    if (token.type === 'heading' && token.depth === 2) {
      flush()
      inMeta = token.text === '기본 정보'
      section = null
      if (!inMeta) {
        section = { id: `s${doc.sections.length + 1}`, title: token.text, blocks: [] }
        doc.sections.push(section)
      }
      continue
    }

    if (inMeta) {
      if (token.type === 'table') {
        doc.meta = (token as Tokens.Table).rows.map(([label, value]) => ({ label: label.text, value: value.text }))
      }
      continue
    }

    if (!section) {
      if (token.type === 'blockquote' && !doc.tagline) doc.tagline = token.text.trim()
      else if (isFigure(token)) doc.introFigures.push(token.raw.trim())
      else intro.push(token)
      continue
    }

    if (isFigure(token)) {
      flush()
      section.blocks.push({ kind: 'figure', html: token.raw.trim() })
      continue
    }
    text.push(token)
  }
  flush()
  doc.introHtml = intro.length ? render(intro) : ''
  return doc
}

export type CaseStep = { id: string; num: string; title: string }

/**
 * 왼쪽 목차와 구간 번호 (2026-12-19 Norrø 참고, 지영님 결정).
 * 맨 위 요약에 '문제'가 있으면 01(id s0)이고, 본문 구간이 차례로 이어진다. 링크는 번호를 붙이지 않는다.
 */
function summaryTitle(doc: CaseDoc): string[] {
  const m = doc.introHtml.match(/<h3>([^<]+)<\/h3>/)
  return m ? [m[1]] : []
}

export function caseSteps(doc: CaseDoc): CaseStep[] {
  const items = [
    // 요약의 첫 소제목(배경 또는 문제)이 01이 된다. 그 아래 문제·해결은 01 안에 든다
    ...summaryTitle(doc).map(title => ({ id: 's0', title })),
    ...doc.sections.filter(s => s.title !== '링크').map(s => ({ id: s.id, title: s.title })),
  ]
  return items.map((s, i) => ({ ...s, num: String(i + 1).padStart(2, '0') }))
}
