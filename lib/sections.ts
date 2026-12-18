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

export type HeaderTone = 'sea' | 'shore' | 'sand'

/**
 * 메뉴 색: 바다 위 sea(모래색 글자) → 해변 그림의 밝은 물가 위 shore(바다색 글자, 바탕 없음) → 바다 구간이 끝나면 sand(모래색 바탕).
 * lightTop: 해변 그림이 밝아지는 줄(페이지 위치). 메뉴 가운데가 거기 닿으면 shore
 */
export function headerTone(y: number, seaBottom: number, headerH: number, lightTop = Infinity): HeaderTone {
  if (y + headerH >= seaBottom) return 'sand'
  return y + headerH / 2 >= lightTop ? 'shore' : 'sea'
}
