// 컨셉 그림 조각이 모이는 움직임의 상태 (라스트원)
// armed: 조각을 바깥에 숨겨 둔 상태, shown: 조각이 모여 그림이 보이는 상태
export type RevealState = { armed: boolean; shown: boolean }

// 그림이 35% 넘게 보이면 모인다
export const REVEAL_AT = 0.35

// 화면에 얼마나 보이는지(visible, ratio)를 받아 다음 상태를 정한다.
// - 화면 밖으로 완전히 나가면 조각을 다시 흩어 둔다 → 돌아올 때마다 다시 모인다.
// - 보이던 그림을 갑자기 숨기지 않는다 (처음부터 보이던 그림, 반쯤 걸친 그림).
// - 움직임 줄이기를 켠 사람에게는 늘 그대로 보여 준다.
export function nextReveal(
  prev: RevealState,
  { visible, ratio, reducedMotion }: { visible: boolean; ratio: number; reducedMotion: boolean },
): RevealState {
  if (reducedMotion) return { armed: false, shown: false }
  if (!visible) return { armed: true, shown: false }
  if (prev.armed && ratio >= REVEAL_AT) return { armed: true, shown: true }
  return prev
}

// 결과 장면 영상 (라스트원): 화면에 보일 때만 반복 재생하고, 움직임 줄이기면 첫 화면에 멈춘다
export function shouldPlayLoop({ visible, reducedMotion }: { visible: boolean; reducedMotion: boolean }): boolean {
  return visible && !reducedMotion
}
