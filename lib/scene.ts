/** [진행률 0~1, 값] 쌍의 목록. 진행률 순서로 적는다. */
export type Track = [number, number][]

export type Scene = {
  /** 서퍼 위치(화면 %), 기울기(°), 크기. 처음 자리·크기는 지영님 피그마 시안(2026-12-21): 1440×900에서 가운데 1196,682, 폭 0.75배 */
  surferX: number
  surferY: number
  surferRot: number
  surferScale: number
  /** 엎드려 노 젓는 서퍼 (파도에 덮이는 정도는 coverage로 따로 뺀다) */
  paddle: number
  /** 파도 뒤 서서 타는 서퍼 */
  ride: number
  /** 덮치는 파도의 진행 0~1 (화면에서 그리는 파도의 앞선 위치가 된다) */
  wave: number
  /** 첫 화면: 큰 제목 · 이름 · 스크롤 안내 */
  first: number
  /** 두 번째 화면: Focus. Direct. Make.와 뜻 (첫 화면 글과 같은 자리) */
  keywords: number
  /** 키워드 옆 뜻 (두 번째 문구) */
  meanings: number
  /** 해변 층 위치(%). 100이면 화면 아래 밖, 0이면 화면을 다 덮음 */
  shoreY: number
  /** 해변으로 내려가는 카메라 0~1 (바다 그림이 점점 가까워진다) */
  camera: number
}

/**
 * 바다 장면 키프레임. 위치는 화면 너비·높이의 %, 기울기는 도(°).
 * 엎드려 노 젓기(큰 제목과 이름) → 파도가 밀려와 덮음 → 서서 타며 다시 나타남 → 같은 자리에 소개·키워드와 뜻
 * → 카메라가 내려가듯 바다가 가까워지며 해변이 올라옴 (해변 위쪽은 바다에 옅게 섞임)
 */
export const tracks: Record<keyof Scene, Track> = {
  surferX: [[0, 83], [0.3, 55], [0.36, 55], [0.37, 42], [0.76, 64], [1, 68]],
  surferY: [[0, 76], [0.3, 54], [0.36, 54], [0.37, 66], [0.76, 76], [1, 82]],
  surferRot: [[0, 0], [0.3, 3], [0.36, 3], [0.37, -4], [0.76, 2], [1, 2]],
  surferScale: [[0, 0.75], [0.37, 0.75], [0.371, 0.85], [0.46, 1], [0.78, 1], [1, 1.35]],
  paddle: [[0, 1], [0.4, 1], [0.44, 0], [1, 0]],
  ride: [[0, 0], [0.38, 0], [0.46, 1], [1, 1]],
  // 파도는 0.04~0.64에 걸쳐 넓게 지나간다 (2026-12-22 지영님 C안: 예전 0.18~0.5는 너무 빨리 지나감)
  wave: [[0, 0], [0.04, 0], [0.64, 1], [1, 1]],
  first: [[0, 1], [0.12, 1], [0.22, 0], [1, 0]],
  keywords: [[0, 0], [0.52, 0], [0.6, 1], [0.76, 1], [0.8, 0], [1, 0]],
  meanings: [[0, 0], [0.52, 0], [0.6, 1], [0.76, 1], [0.8, 0], [1, 0]],
  shoreY: [[0, 100], [0.8, 100], [1, 0]],
  camera: [[0, 0], [0.78, 0], [1, 1]],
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
/** 해변 그림이 밝아지는 높이 비율(무대 높이 기준). 이 아래로는 어두운 물이 거의 없어(10% 미만, PC·휴대폰 그림에서 잼) 메뉴 글자를 바다색으로 바꾼다 */
export const shoreLightFrom = 0.45
