import { describe, it, expect } from 'vitest'
import { shoreRippleRows } from './shore'

// 해변 그림(PC): 2400×1357, 무대 1440×900에서는 높이에 맞춰 1591×900으로 놓인다 → 모래만 남는 줄은 900 × 0.83 = 747
const IMG = [2400, 1357] as const

describe('shoreRippleRows (해변 그림의 물을 일렁이게 그릴 무대 줄)', () => {
  it('장면 안(무대가 화면을 덮음)에서는 바다 캔버스가 그리므로 그리지 않는다', () =>
    expect(shoreRippleRows(0, 1440, 900, ...IMG)).toBeNull())
  it('무대 위쪽 바다 띠가 아직 화면에 걸쳐 있으면 그리지 않는다', () =>
    expect(shoreRippleRows(-180, 1440, 900, ...IMG)).toBeNull())
  it('메뉴로 About에 왔을 때(위에 해변이 292px 걸침): 보이는 첫 줄부터 모래가 시작되는 줄까지만', () =>
    expect(shoreRippleRows(-608, 1440, 900, ...IMG)).toEqual([608, 747]))
  it('물가가 화면 위로 다 지나가면(모래만 보임) 그리지 않는다', () =>
    expect(shoreRippleRows(-760, 1440, 900, ...IMG)).toBeNull())
  it('무대가 화면 밖이면 그리지 않는다', () => expect(shoreRippleRows(-900, 1440, 900, ...IMG)).toBeNull())
  it('가로로 긴 화면(2560×1080)은 그림이 폭에 맞춰 위가 잘리므로 모래 줄도 그만큼 내려간다', () =>
    expect(shoreRippleRows(-800, 2560, 1080, ...IMG)).toEqual([800, 834]))
})
