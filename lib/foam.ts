/**
 * 해변으로 넘어갈 때: 해변 층 위쪽은 옅게 바다에 섞이고(위로 올라가는 거품 줄 없음),
 * 해변이 다 올라오면 해변 그림의 거품 결이 모래 쪽(아래)으로 쓸려 내려가며 사라진다.
 */
import { clamp01 } from './motion'

/** 거품 쓸림 앞선의 높이 (해변 층 높이 비율): 해변 그림의 물 쪽 → 모래 바로 앞 */
export function washFront(wash: number): number {
  return 0.32 + 0.48 * clamp01(wash)
}

/** 거품 쓸림의 진하기: 금방 나타났다가 모래에 닿으며 사라진다 */
export function washOpacity(wash: number): number {
  const w = clamp01(wash)
  return Math.min(1, w / 0.15) * clamp01((1 - w) / 0.35)
}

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
