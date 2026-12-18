/** 해변 그림(shore.webp, shore-phone.webp 둘 다)에서 이 높이(그림 높이 비율)부터 아래는 가로 전체가 모래다 (그림에서 재면 0.828) */
export const SHORE_SAND_ROW = 0.83

/**
 * 해변 그림의 물결이 밀려오는 방향 [x, y] (길이 1, y는 아래가 +).
 * 물가 줄(젖은 모래 경계)에 수직으로 모래 쪽을 향한다. 줄 기울기는 그림에서 잰 값:
 * PC 그림(shore.webp, 가로로 김)은 오른쪽으로 8.2° 올라가고, 휴대폰 그림(shore-phone.webp, 세로로 김)은 2.3° 올라간다.
 */
export function shoreWaveDir(imgW: number, imgH: number): [number, number] {
  const deg = imgW >= imgH ? 8.2 : 2.3
  const rad = (deg * Math.PI) / 180
  return [Math.sin(rad), Math.cos(rad)]
}

/**
 * 해변 그림의 물을 일렁이게 그릴 줄 범위 [위, 아래] (해변 그림 윗변에서부터 CSS px).
 * - 화면에 보이는 줄 중 물이 있는 줄만. 물이 화면 밖이면 null
 * - 위쪽 바다(바다 캔버스)가 함께 보여도 그린다: 해변 장면에서 눈에 보이는 물은 대부분 해변 그림이라서
 * 그림은 CSS처럼 object-fit: cover, 아래 맞춤(object-position 50% 100%)으로 놓인다.
 * shoreY: 해변 층이 내려가 있는 정도(%, 0 = 제자리, 100 = 화면 아래 밖), stageTop: 무대 윗변의 화면 위치(px, 위로 밀려나면 음수)
 */
export function shoreRippleRows(
  shoreY: number,
  stageTop: number,
  stageW: number,
  stageH: number,
  imgW: number,
  imgH: number,
): [number, number] | null {
  const k = Math.max(stageW / imgW, stageH / imgH)
  const sand = stageH - imgH * k * (1 - SHORE_SAND_ROW)
  // 해변 그림 윗변의 화면 위치. 화면은 0 ~ stageH (무대가 화면 높이와 같다)
  const shoreTop = stageTop + (stageH * shoreY) / 100
  const from = Math.max(0, Math.floor(-shoreTop))
  const to = Math.min(stageH - shoreTop, Math.ceil(sand - 1e-6))
  return from < to ? [from, Math.floor(to)] : null
}
