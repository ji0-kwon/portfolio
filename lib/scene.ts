/** [진행률 0~1, 값] 쌍의 목록. 진행률 순서로 적는다. */
export type Track = [number, number][]

export type Scene = {
  surferX: number
  surferY: number
  surferRot: number
  surferOpacity: number
  waveX: number
  waveOpacity: number
  line1: number
  line2: number
  shoreY: number
}

/**
 * 바다 장면 키프레임. 위치는 장면 너비·높이의 %, 기울기는 도(°).
 * 처음 → 나아감 → 파도가 덮치고 서퍼가 사라짐(넘어짐) → 다시 나타남 → 해변 쪽으로 → 모래가 덮음
 */
export const tracks: Record<keyof Scene, Track> = {
  surferX: [[0, 70], [0.3, 55], [0.42, 52], [0.58, 45], [0.72, 50], [1, 55]],
  surferY: [[0, 68], [0.3, 52], [0.42, 50], [0.58, 52], [0.72, 55], [1, 92]],
  surferRot: [[0, 0], [0.3, 0], [0.42, 20], [0.58, 40], [0.72, 10], [1, 10]],
  surferOpacity: [[0, 1], [0.36, 1], [0.42, 0], [0.5, 0], [0.58, 0.4], [0.66, 1], [1, 1]],
  waveX: [[0, -120], [0.28, -120], [0.42, 0], [0.58, 130], [1, 130]],
  waveOpacity: [[0, 0], [0.28, 0], [0.32, 1], [0.55, 1], [0.6, 0], [1, 0]],
  line1: [[0, 1], [0.12, 1], [0.25, 0], [1, 0]],
  line2: [[0, 0], [0.62, 0], [0.72, 1], [0.85, 1], [0.95, 0], [1, 0]],
  shoreY: [[0, 100], [0.8, 100], [1, 0]],
}

export function valueAt(track: Track, p: number): number {
  const first = track[0]
  const last = track[track.length - 1]
  if (p <= first[0]) return first[1]
  if (p >= last[0]) return last[1]
  for (let i = 1; i < track.length; i++) {
    const [p1, v1] = track[i]
    if (p <= p1) {
      const [p0, v0] = track[i - 1]
      return v0 + ((v1 - v0) * (p - p0)) / (p1 - p0)
    }
  }
  return last[1]
}

/** 장면 구간 안에서 얼마나 내려왔는지(0~1). 구간 높이에서 화면 높이를 뺀 만큼이 움직이는 거리다. */
export function progressOf(sectionTop: number, sectionHeight: number, viewportH: number, y: number): number {
  const distance = sectionHeight - viewportH
  if (distance <= 0) return 0
  return Math.min(1, Math.max(0, (y - sectionTop) / distance))
}

export function sceneAt(p: number): Scene {
  const scene = {} as Scene
  for (const key of Object.keys(tracks) as (keyof Scene)[]) {
    scene[key] = valueAt(tracks[key], p)
  }
  return scene
}

/**
 * 모래(해변)가 시작되는 페이지 위치. 메뉴 색을 바꾸는 기준선이다.
 * 장면 무대는 구간 안에서 화면에 붙어 있으므로, 무대 윗선 + 해변 그림이 올라온 정도 + 그림 속 모래 위치(sandFrom)로 계산한다.
 */
export function seaEdge(sectionTop: number, sectionHeight: number, viewportH: number, y: number, sandFrom = 0): number {
  const sectionBottom = sectionTop + sectionHeight
  const stageTop = Math.min(Math.max(y, sectionTop), Math.max(sectionTop, sectionBottom - viewportH))
  const p = progressOf(sectionTop, sectionHeight, viewportH, y)
  return Math.min(sectionBottom, stageTop + (sceneAt(p).shoreY / 100 + sandFrom) * viewportH)
}

/** 해변 그림(shore.webp)에서 모래가 시작되는 높이 비율. 그 위는 물이라 메뉴는 아직 바다 색으로 둔다 */
export const shoreSandFrom = 0.8
