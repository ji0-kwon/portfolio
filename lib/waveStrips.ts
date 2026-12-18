/**
 * 파도 무늬 띠 두 장의 자리. 지영님 그림에서 잘라 내 파도에 입힌다 (scripts/make-wave-textures.mjs가 만들고 lib/seaGl.ts가 쓴다).
 * - 물빛 띠: 바다 그림(배경.png)에서 모래 바로 앞, 옅은 물빛 층이 겹친 부분. 파도 앞쪽 색과 붓 자국이 된다.
 * - 거품 띠: 해변 그림(배경-모래사장.png)의 흰 거품 줄. 파도 앞선 거품의 결과 그 뒤 풀리는 거품이 된다 (모양은 장면이 정한다).
 * 좌표 단위는 그림 높이 = 1 (가로 2688 · 세로 1520 원본 기준). PC·휴대폰 바다 그림 모두 원본 높이를 다 써서 같은 단위다.
 */
// 그림을 자르는 스크립트(node)도 이 파일을 읽으므로 다른 파일을 불러오지 않는다. 파도 방향은 motion.ts의 WAVE_DIR와 같다
export const DIR: [number, number] = [2 / Math.sqrt(5), 1 / Math.sqrt(5)]

export const PAINT_ASPECT = 2688 / 1520

/** 띠 그림의 해상도: 그림 높이 1당 픽셀 */
export const STRIP_RES = 1000

/** 물빛 띠: 파도 방향(depth)과 옆 방향(side)으로 자른 직사각형 */
export const BAND = {
  /** 파도 방향 위치: 깊은 쪽 → 모래 바로 앞 */
  depth: [1.05, 1.74] as [number, number],
  /** 옆 방향 위치 */
  side: [-0.45, 0.22] as [number, number],
}

/** 거품 띠: 해변 그림의 물결선이 기운 각도(오른쪽이 올라감)와 기준점 */
export const FOAM = {
  tilt: (12 * Math.PI) / 180,
  origin: [0, 0.586] as [number, number],
  /** 물결선과 수직인 깊이: 음수가 바다 쪽(파도 뒤), 양수가 모래 쪽. 큰 쪽 끝을 파도 앞선에 맞춘다 */
  depth: [-0.27, 0.2] as [number, number],
  /** 물결선을 따라 쓰는 구간 */
  side: [0.1, 1.45] as [number, number],
}

export type Vec = [number, number]

/** 물빛 띠 안의 (깊이, 옆) → 그림 좌표 */
export function bandPoint(depth: number, side: number): Vec {
  const [dx, dy] = DIR
  return [depth * dx - side * dy, depth * dy + side * dx]
}

/** 거품 띠 안의 (깊이, 옆) → 그림 좌표. 깊이는 모래 쪽이 양수 */
export function foamPoint(depth: number, side: number): Vec {
  const s = Math.sin(FOAM.tilt)
  const c = Math.cos(FOAM.tilt)
  return [FOAM.origin[0] + depth * s + side * c, FOAM.origin[1] + depth * c - side * s]
}

export function insidePaint([x, y]: Vec): boolean {
  return x >= 0 && y >= 0 && x <= PAINT_ASPECT && y <= 1
}

/** 0 → 1 → 0으로 접히는 반복. 띠보다 긴 화면에서 띠를 거울처럼 이어 쓴다 */
export function mirror(x: number): number {
  return 1 - Math.abs(1 - (((x % 2) + 2) % 2))
}
