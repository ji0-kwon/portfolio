/** 장면 루프가 쓰는 작은 계산들. 브라우저 없이 시험할 수 있게 순수 함수로 둔다. */

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v))

/** 현재 값이 목표를 지수적으로 따라간다. rate가 클수록 빨리 붙는다 (마우스 휠의 계단을 부드럽게). */
export function approach(cur: number, goal: number, dt: number, rate = 5): number {
  return cur + (goal - cur) * (1 - Math.exp(-dt * rate))
}

/** 터치 화면이거나 짧은 쪽이 600px 미만이면 휴대폰으로 보고 가볍게 그린다. */
export function isPhone(width: number, height: number, coarse: boolean): boolean {
  return coarse || Math.min(width, height) < 600
}

/** 캔버스 선명도(화면 픽셀 배수). 수채화라 휴대폰은 1배로도 충분하다. */
export function renderScale({ dpr, width, phone }: { dpr: number; width: number; phone: boolean }): number {
  return phone ? Math.min(dpr, 1) : Math.min(dpr, 1.5, 1800 / width)
}

/** 이번 프레임에 바다를 다시 그릴지. 휴대폰은 쉬는 동안 1초에 30번만 그린다. */
export function frameDue(now: number, last: number, busy: boolean, phone: boolean): boolean {
  // 33ms가 아니라 28ms: 60Hz 두 프레임(33.3ms)이 시계 오차로 조금 짧게 와도 건너뛰지 않게 (120Hz는 네 프레임마다)
  return busy || !phone || now - last >= 28
}

/** 파도가 밀려오는 방향 (오른쪽 아래, 바다 그림의 물결 기울기와 같다). 화면 높이 단위 좌표에서 쓴다. */
export const WAVE_DIR: [number, number] = [2 / Math.sqrt(5), 1 / Math.sqrt(5)]
/** 파도 앞선부터 꼬리까지의 길이 (화면 높이 단위) */
export const WAVE_LENGTH = 0.9

/** 화면에서 파도 방향으로 가장 먼 점(오른쪽 아래 모서리)까지의 거리 */
const reach = (aspect: number) => aspect * WAVE_DIR[0] + WAVE_DIR[1]

/** 파도 진행(0~1) → 앞선 위치. 0이면 화면 밖 왼쪽 위, 1이면 꼬리까지 오른쪽 아래 밖으로 나간다. */
export function waveFront(w: number, aspect: number): number {
  const from = -0.45
  return from + (reach(aspect) + WAVE_LENGTH - from) * w
}

/** 파도가 화면 비율 위치 (x, y)를 덮은 정도 0~1. 앞선이 닿기 조금 전부터 덮이기 시작한다. */
export function coverage(x: number, y: number, front: number, aspect: number): number {
  const q = x * aspect * WAVE_DIR[0] + y * WAVE_DIR[1]
  return clamp01((front - q + 0.05) / 0.07)
}

/**
 * 해변으로 내려가는 카메라(0~1) → 바다 그림을 더 크게(zoom에 더할 값), 보는 자리(object-position)는 그림 아래쪽(해변 쪽)으로.
 * 첫 화면은 아주 높은 곳에서 본 바다, 해변 그림은 가까이서 본 그림이라 그 사이를 이어 준다.
 * 시작 자리 [0.3, 0.5]는 globals.css .sea-bg img의 object-position과 같다.
 */
export function descend(camera: number): { zoom: number; pos: [number, number] } {
  const c = clamp01(camera)
  const s = c * c * (3 - 2 * c)
  return { zoom: 0.75 * s, pos: [0.3 + 0.1 * s, 0.5 + 0.25 * s] }
}

/**
 * 서서 타는 서퍼의 움직임 (2026-12-21 지영님 요청: 타는 중에도 눈에 보이게).
 * 약 3.5초마다 보드를 좌우로 꺾으며 그쪽으로 몸이 기울고, 물결을 넘으며 오르내린다.
 * T: 초. x·y는 1440 화면의 서퍼(폭 232px) 기준 px, rot은 도. 화면에서는 서퍼 크기에 맞춰 줄인다.
 */
export function rideSway(T: number): { x: number; y: number; rot: number } {
  const carve = Math.sin(T * 1.8)
  return { x: carve * 14, y: Math.sin(T * 2.6 + 0.8) * 8, rot: carve * 6 }
}
