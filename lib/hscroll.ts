// Projects 가로 스크롤 계산 (2026-12-22 지영님 요청)
// PC: 구간이 화면에 고정된 동안 세로로 1px 내리면 카드 줄이 왼쪽으로 1px 간다.

const clamp01 = (v: number) => Math.min(Math.max(v, 0), 1)

/** 진행 바 칸 하나가 채워진 정도(0~1). 전체 진행률을 칸 수로 나눠 왼쪽 칸부터 차례로 채운다 */
export function segmentFill(progress: number, index: number, count: number): number {
  if (count <= 0) return 0
  return clamp01(clamp01(progress) * count - index)
}

/**
 * 끌었다 놓으면 멈출 수 있는 자리(px): 카드마다 왼쪽 끝이 보이는 창 왼쪽에 오는 곳.
 * 끝까지 민 거리(max)를 넘는 카드는 끝 자리로 모으고, 같은 자리는 하나만 남긴다.
 */
export function snapPoints(cardLefts: number[], max: number): number[] {
  const end = Math.max(max, 0)
  const points = cardLefts.map(x => Math.min(Math.max(x, 0), end))
  return [...new Set([0, ...points, end].map(p => Math.round(p)))].sort((a, b) => a - b)
}

/**
 * 키보드로 카드를 고르면, 그 카드가 다 보이게 카드 줄을 얼마나 밀어야 하는지(px).
 * 이미 다 보이면 지금 자리를 그대로 돌려준다. 0 ~ distance 사이로 자른다.
 */
export function focusScrollX(
  cardLeft: number,
  cardWidth: number,
  currentX: number,
  viewWidth: number,
  distance: number,
): number {
  let x = currentX
  if (cardLeft < currentX) x = cardLeft
  else if (cardLeft + cardWidth > currentX + viewWidth) x = cardLeft + cardWidth - viewWidth
  return Math.min(Math.max(x, 0), Math.max(distance, 0))
}
