import { seaShows } from './foam'

/** 해변 그림(shore.webp, shore-phone.webp 둘 다)에서 이 높이(그림 높이 비율)부터 아래는 가로 전체가 모래다 (그림에서 재면 0.828) */
export const SHORE_SAND_ROW = 0.83

/**
 * 해변 그림의 물을 일렁이게 그릴 무대 줄 범위 [위, 아래] (무대 윗변에서부터 CSS px).
 * - 무대 위쪽 바다 띠가 화면에 걸쳐 있으면 바다 캔버스가 그리는 중이라 null (두 캔버스가 한꺼번에 돌지 않게)
 * - 화면에 보이는 줄 중 물이 있는 줄만. 물이 화면 밖이면 null
 * 그림은 CSS처럼 object-fit: cover, 아래 맞춤(object-position 50% 100%)으로 놓인다.
 * stageTop: 무대 윗변의 화면 위치(px, 위로 밀려나면 음수)
 */
export function shoreRippleRows(
  stageTop: number,
  stageW: number,
  stageH: number,
  imgW: number,
  imgH: number,
): [number, number] | null {
  if (seaShows(0, stageTop, stageH)) return null
  const k = Math.max(stageW / imgW, stageH / imgH)
  const sand = stageH - imgH * k * (1 - SHORE_SAND_ROW)
  const from = Math.max(0, Math.floor(-stageTop))
  const to = Math.min(stageH, Math.ceil(sand - 1e-6))
  return from < to ? [from, to] : null
}
