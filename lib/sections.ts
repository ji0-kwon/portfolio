export type SectionTop = { id: string; top: number }

/**
 * 메뉴 바로 아래 선(y + headerH)을 지난 구간 중 마지막 것이 지금 구간이다.
 * 페이지 맨 아래에 닿으면(atBottom) 짧은 마지막 구간도 지금 구간으로 본다.
 */
export function activeSection(tops: SectionTop[], y: number, headerH: number, atBottom = false): string {
  if (atBottom && tops.length) return tops[tops.length - 1].id
  let current = tops[0]?.id ?? ''
  // 브라우저는 스크롤 위치를 정수로 반올림하지만 구간 시작은 소수점일 수 있어 1px 여유를 둔다
  for (const s of tops) {
    if (s.top <= y + headerH + 1) current = s.id
  }
  return current
}

/** 바다 구간 끝이 메뉴 아래로 지나가면 메뉴 바탕을 모래색으로 바꾼다. */
export function headerTone(y: number, seaBottom: number, headerH: number): 'sea' | 'sand' {
  return y + headerH >= seaBottom ? 'sand' : 'sea'
}
