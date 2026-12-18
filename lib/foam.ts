/** 해변으로 넘어갈 때: 해변 층 위쪽은 옅게 바다에 섞인다 (위로 올라가는 거품 줄이나 따로 뜨는 거품 층 없음). */

/** 해변 층 위쪽에서 바다가 비쳐 보이는 높이 (globals.css .shore 마스크의 30%와 같게) */
export const SEA_BAND = 0.3

/**
 * 바다가 화면에 조금이라도 보이는가.
 * 해변이 다 올라와도 해변 층 위쪽은 옅어 바다가 비친다. 무대가 위로 밀려나 그 띠까지 화면 밖으로 나가야 안 보인다.
 * shoreY: 해변 층이 내려가 있는 정도(%, 100 = 화면 아래 밖), stageTop: 무대 윗변의 화면 위치(px), stageH: 무대 높이(px)
 */
export function seaShows(shoreY: number, stageTop: number, stageH: number): boolean {
  return stageTop + stageH * Math.min(1, shoreY / 100 + SEA_BAND) > 0
}
