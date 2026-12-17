export type SectionTop = { id: string; top: number }

/** 메뉴 바로 아래 선(y + headerH)을 지난 구간 중 마지막 것이 지금 구간이다. */
export function activeSection(tops: SectionTop[], y: number, headerH: number): string {
  let current = tops[0]?.id ?? ''
  for (const s of tops) {
    if (s.top <= y + headerH) current = s.id
  }
  return current
}

/** 바다 구간 끝이 메뉴 아래로 지나가면 메뉴 바탕을 모래색으로 바꾼다. */
export function headerTone(y: number, seaBottom: number, headerH: number): 'sea' | 'sand' {
  return y + headerH >= seaBottom ? 'sand' : 'sea'
}
