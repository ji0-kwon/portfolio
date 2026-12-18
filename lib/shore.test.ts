import { describe, it, expect } from 'vitest'
import { shoreRippleRows, shoreWaveDir } from './shore'

// 해변 그림(PC): 2400×1357, 무대 1440×900에서는 높이에 맞춰 1591×900으로 놓인다 → 모래만 남는 줄은 900 × 0.83 = 747
const IMG = [2400, 1357] as const

// 첫 인자 shoreY: 해변 층이 내려가 있는 정도(%, 0 = 제자리, 100 = 화면 아래 밖). 줄은 해변 그림 기준(px)
describe('shoreRippleRows (해변 그림의 물을 일렁이게 그릴 줄)', () => {
  it('해변 장면(해변이 다 올라옴): 위쪽 바다가 보여도 물가 전체를 그린다', () =>
    expect(shoreRippleRows(0, 0, 1440, 900, ...IMG)).toEqual([0, 747]))
  it('해변에서 About으로 내려가는 중(무대가 180px 올라감): 보이는 첫 줄부터 모래 줄까지', () =>
    expect(shoreRippleRows(0, -180, 1440, 900, ...IMG)).toEqual([180, 747]))
  it('메뉴로 About에 왔을 때(위에 해변이 292px 걸침): 보이는 첫 줄부터 모래가 시작되는 줄까지만', () =>
    expect(shoreRippleRows(0, -608, 1440, 900, ...IMG)).toEqual([608, 747]))
  it('물가가 화면 위로 다 지나가면(모래만 보임) 그리지 않는다', () =>
    expect(shoreRippleRows(0, -760, 1440, 900, ...IMG)).toBeNull())
  it('무대가 화면 밖이면 그리지 않는다', () => expect(shoreRippleRows(0, -900, 1440, 900, ...IMG)).toBeNull())
  it('가로로 긴 화면(2560×1080)은 그림이 폭에 맞춰 위가 잘리므로 모래 줄도 그만큼 내려간다', () =>
    expect(shoreRippleRows(0, -800, 2560, 1080, ...IMG)).toEqual([800, 834]))
  it('해변이 아직 화면 아래 밖에 있으면(앞 장면들) 그리지 않는다', () =>
    expect(shoreRippleRows(100, 0, 1440, 900, ...IMG)).toBeNull())
  it('해변이 올라오는 중(절반): 화면 안에 들어온 위쪽 절반만', () =>
    expect(shoreRippleRows(50, 0, 1440, 900, ...IMG)).toEqual([0, 450]))
  it('해변이 막 올라오기 시작함(90%): 화면 안에 들어온 90px만', () =>
    expect(shoreRippleRows(90, 0, 1440, 900, ...IMG)).toEqual([0, 90]))
})

// 물결은 물가 줄(젖은 모래 경계)에 수직으로, 모래 쪽(아래)으로 밀려온다. 기울기는 그림에서 잰 값
describe('shoreWaveDir (해변 그림의 물결 방향)', () => {
  it('PC 그림(가로로 김): 물가 줄이 오른쪽으로 8.2° 올라가므로 거의 아래, 살짝 오른쪽', () => {
    const [x, y] = shoreWaveDir(2400, 1357)
    expect(x).toBeCloseTo(0.143, 2)
    expect(y).toBeCloseTo(0.99, 2)
  })
  it('휴대폰 그림(세로로 김): 물가 줄이 2.3° 올라가므로 거의 바로 아래', () => {
    const [x, y] = shoreWaveDir(760, 1520)
    expect(x).toBeCloseTo(0.04, 2)
    expect(y).toBeCloseTo(0.999, 2)
  })
})
