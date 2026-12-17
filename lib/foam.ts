/** 해변으로 넘어갈 때의 물결선과 거품. 한 번만 만들어 두고 위치 이동으로 올린다 (휴대폰에서 가볍게). */

/** 물결선 높이: 해변 층 윗선에서 아래로 떨어진 거리(화면 높이 비율). 해변 쪽(오른쪽)으로 기울고 두 겹으로 출렁인다. */
export function edgeY(x: number): number {
  return 0.095 + (x - 0.5) * 0.16 + Math.sin(x * 9) * 0.028 + Math.sin(x * 23) * 0.012
}

/** 해변 층에 씌울 마스크: 물결선 위는 투명(바다가 보임), 아래는 해변 그림. */
export function edgeMask(): string {
  const pts: string[] = []
  for (let i = 0; i <= 60; i++) {
    const x = i / 60
    pts.push(`${(x * 1000).toFixed(1)},${(edgeY(x) * 1000).toFixed(1)}`)
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" preserveAspectRatio="none"><path d="M${pts.join(' L')} L1000,1000 L0,1000 Z" fill="#000"/></svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

/** 정해진 순서로 나오는 난수 (같은 seed면 같은 거품 모양) */
function random(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * 거품 점들. x는 0~1, y는 물결선에서 바다 쪽으로 떨어진 정도(0~1).
 * 물결선 가까이에 빽빽하고 크며, 바다 쪽으로 갈수록 성기고 작아진다 (시안의 레이스 거품).
 */
export function foamDots(count: number, seed = 1): { x: number; y: number; r: number; a: number }[] {
  const rnd = random(seed)
  const dots = []
  for (let i = 0; i < count; i++) {
    const x = rnd()
    const d = rnd()
    const big = rnd()
    dots.push({ x, y: d * d * d, r: 1 + big * big * big * (1 - d) * 8.5 + (1 - d) * 2, a: (1 - d * 0.85) * 0.8 })
  }
  return dots
}

/** 해변 층 위쪽에서 물결선이 내려올 수 있는 가장 아래 (edgeY는 이 안에 있다) */
export const SEA_BAND = 0.2

/**
 * 바다가 화면에 조금이라도 보이는가.
 * 해변이 다 올라와도 물결선 위로 바다 띠가 남는다. 무대가 위로 밀려나 그 띠까지 화면 밖으로 나가야 안 보인다.
 * shoreY: 해변 층이 내려가 있는 정도(%, 100 = 화면 아래 밖), stageTop: 무대 윗변의 화면 위치(px), stageH: 무대 높이(px)
 */
export function seaShows(shoreY: number, stageTop: number, stageH: number): boolean {
  return stageTop + stageH * Math.min(1, shoreY / 100 + SEA_BAND) > 0
}
