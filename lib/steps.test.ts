import { describe, expect, it } from 'vitest'
import { tracks, valueAt } from './scene'
import {
  FIRST_STEP_RESPONSE,
  STOPS,
  SWIPE_MIN,
  WHEEL_RESPONSE,
  stepResponse,
  decide,
  nearestStop,
  nearly,
  nextStop,
  project,
  releaseVelocity,
  rubberband,
  settled,
  springStep,
  swipeTarget,
  wheelAction,
} from './steps'
import { sceneAt } from './scene'

describe('STOPS (첫 화면 장면이 멈추는 곳)', () => {
  it('첫 화면 → 서서 타는 서퍼와 뜻 → 해변', () => expect(STOPS).toEqual([0, 0.68, 1]))
  it('가운데 멈춤에서는 뜻이 다 보이고 서서 타는 서퍼만 있다', () => {
    const s = sceneAt(STOPS[1])
    expect(s.meanings).toBe(1)
    expect(s.ride).toBe(1)
    expect(s.paddle).toBe(0)
  })
})

describe('nextStop (다음 멈춤)', () => {
  it('아래로: 첫 화면 → 가운데', () => expect(nextStop(0, 1)).toBe(0.68))
  it('아래로: 가운데 → 해변', () => expect(nextStop(0.68, 1)).toBe(1))
  it('아래로: 해변 다음은 없다 (보통 스크롤)', () => expect(nextStop(1, 1)).toBeNull())
  it('위로: 해변 → 가운데', () => expect(nextStop(1, -1)).toBe(0.68))
  it('위로: 첫 화면 위는 없다', () => expect(nextStop(0, -1)).toBeNull())
  it('멈춤 사이에 있으면 그 방향의 가까운 멈춤', () => {
    expect(nextStop(0.3, 1)).toBe(0.68)
    expect(nextStop(0.3, -1)).toBe(0)
  })
  it('멈춤에 거의 닿아 있으면 그 다음 멈춤', () => expect(nextStop(0.675, 1)).toBe(1))
})

describe('decide (스크롤 한 번을 장면 넘김으로 바꿀지)', () => {
  // 장면 구간: 스크롤 0 ~ 2700px (400vh - 100vh, 화면 높이 900)
  const start = 0
  const end = 2700
  it('첫 화면에서 아래로 → 가운데 장면으로', () => expect(decide(0, start, end, 100)).toEqual({ to: 0.68 }))
  it('가운데에서 위로 → 첫 화면으로', () => expect(decide(0.68 * end, start, end, -100)).toEqual({ to: 0 }))
  it('해변(장면 끝)에서 아래로 → 보통 스크롤 (About으로)', () => expect(decide(end, start, end, 100)).toBeNull())
  it('About 안에서 위로 → 보통 스크롤', () => expect(decide(end + 600, start, end, -100)).toBeNull())
  it('About에서 위로 올라오다 장면 끝을 넘으면 해변에서 멈춘다', () =>
    expect(decide(end + 40, start, end, -100)).toEqual({ to: 1 }))
  it('첫 화면에서 위로 → 아무것도 하지 않음', () => expect(decide(0, start, end, -100)).toBeNull())
  it('장면 구간이 없으면 보통 스크롤', () => expect(decide(0, 0, 0, 100)).toBeNull())
})

describe('휠·키보드로 넘길 때 바로 반응한다 (12-21 지영님 요청: 한 번 스크롤에 바로 다음 장면)', () => {
  /** 멈춘 채 출발해 t초 뒤 움직인 비율 */
  const moved = (t: number) => {
    let x = 0
    let v = 0
    for (let i = 0; i < Math.round(t / 0.004); i++) ({ x, v } = springStep(x, v, 1000, 0.004, WHEEL_RESPONSE))
    return x / 1000
  }
  it('0.1초 만에 3분의 1 넘게 움직인다 (천천히 출발하지 않는다)', () => expect(moved(0.1)).toBeGreaterThan(0.33))
  it('0.4초면 거의 다 도착한다 (90% 넘게)', () => expect(moved(0.4)).toBeGreaterThan(0.9))
  it('지나쳤다 돌아오지 않는다', () => {
    for (let t = 0.05; t < 2; t += 0.05) expect(moved(t)).toBeLessThanOrEqual(1)
  })

  describe('첫 화면 ↔ 키워드 장면은 파도가 보이게 조금 느리게 (2026-12-22 지영님 C안: 파도가 너무 빨리 지나감)', () => {
    it('첫 넘김(내려갈 때, 되돌아올 때)만 FIRST_STEP_RESPONSE, 나머지는 WHEEL_RESPONSE', () => {
      expect(FIRST_STEP_RESPONSE).toBe(0.8)
      expect(stepResponse(0, STOPS[1])).toBe(FIRST_STEP_RESPONSE)
      expect(stepResponse(STOPS[1], 0)).toBe(FIRST_STEP_RESPONSE)
      expect(stepResponse(STOPS[1], 1)).toBe(WHEEL_RESPONSE)
      expect(stepResponse(1, STOPS[1])).toBe(WHEEL_RESPONSE)
    })
    it('첫 스크롤에서 파도가 0.45초 넘게 지나가고, 0.7초 안에 키워드 장면에 거의 닿는다', () => {
      const to = STOPS[1]
      let x = 0
      let v = 0
      let waveIn = NaN
      let waveOut = NaN
      let nearlyThere = NaN
      for (let t = 0.004; t < 2; t += 0.004) {
        ;({ x, v } = springStep(x, v, to, 0.004, stepResponse(0, to)))
        const w = valueAt(tracks.wave, x)
        if (Number.isNaN(waveIn) && w > 0) waveIn = t
        if (Number.isNaN(waveOut) && w >= 1) waveOut = t
        if (Number.isNaN(nearlyThere) && x >= to * 0.95) nearlyThere = t
      }
      expect(waveOut - waveIn).toBeGreaterThan(0.45)
      expect(nearlyThere).toBeLessThan(0.7)
    })
  })

  describe('nearly (앞 넘김이 거의 다 왔는지: 남은 거리가 20% 이하)', () => {
    it('80% 넘게 왔으면 거의 다 온 것', () => expect(nearly(850, 0, 1000)).toBe(true))
    it('절반이면 아직', () => expect(nearly(500, 0, 1000)).toBe(false))
    it('위로 넘길 때도 같다', () => expect(nearly(150, 1000, 0)).toBe(true))
  })

  describe('wheelAction (휠 신호 하나를 어떻게 할지)', () => {
    const base = { used: false, moving: false, nearly: false, inZone: true, hasStep: true, delta: 100 }
    it('가만히 있을 때 한 번 굴리면 바로 다음 장면', () => expect(wheelAction(base)).toBe('step'))
    it('같은 스크롤(관성 포함)의 남은 신호는 삼킨다 (두 장면씩 건너뛰지 않게)', () =>
      expect(wheelAction({ ...base, used: true })).toBe('eat'))
    it('About 쪽에서 남은 신호는 보통 스크롤로', () =>
      expect(wheelAction({ ...base, used: true, inZone: false, hasStep: false })).toBe('pass'))
    it('넘기는 도중 아직 많이 남았을 때 새로 굴리면 그 넘김에 묻힌다', () =>
      expect(wheelAction({ ...base, moving: true })).toBe('use'))
    it('거의 다 왔을 때 새로 굴리면 기다리지 않고 바로 다음 장면', () =>
      expect(wheelAction({ ...base, moving: true, nearly: true })).toBe('step'))
    it('트랙패드를 살짝 스친 정도는 넘기지 않는다', () => expect(wheelAction({ ...base, delta: 2 })).toBe('eat'))
    it('넘길 장면이 없으면 보통 스크롤 (넘기는 중이면 삼킨다)', () => {
      expect(wheelAction({ ...base, hasStep: false })).toBe('pass')
      expect(wheelAction({ ...base, hasStep: false, moving: true })).toBe('eat')
    })
  })
})

describe('손가락으로 밀 때 (애플식, 2026-12-18 지영님 요청)', () => {
  it('project: 놓는 순간의 속도만큼 조금 더 간다 (1초에 1000px이면 약 99px)', () => {
    expect(project(0)).toBe(0)
    expect(project(1000)).toBeCloseTo(99)
    expect(project(-1000)).toBeCloseTo(-99)
  })

  it('nearestStop: 가장 가까운 멈춤', () => {
    expect(nearestStop(0.2)).toBe(0)
    expect(nearestStop(0.5)).toBe(0.68)
    expect(nearestStop(0.9)).toBe(1)
  })

  describe('swipeTarget (어느 장면에서 멈출지)', () => {
    it('살짝 밀었다 놓으면 제자리로 돌아온다', () => expect(swipeTarget(0, SWIPE_MIN - 1)).toBe(0))
    it('충분히 밀면 다음 장면', () => expect(swipeTarget(0, SWIPE_MIN)).toBe(0.68))
    it('위로 밀면 이전 장면', () => expect(swipeTarget(0.68, -SWIPE_MIN)).toBe(0))
    it('아무리 세게 밀어도 한 번에 한 장면', () => expect(swipeTarget(0, 5000)).toBe(0.68))
    it('끝에서 더 밀면 그 자리', () => {
      expect(swipeTarget(1, 200)).toBe(1)
      expect(swipeTarget(0, -200)).toBe(0)
    })
  })

  describe('releaseVelocity (놓는 순간의 손가락 속도, px/s)', () => {
    it('마지막 0.1초 동안 움직인 만큼', () =>
      expect(releaseVelocity([{ t: 0, y: 0 }, { t: 200, y: 10 }, { t: 250, y: 60 }], 250)).toBeCloseTo(1000))
    it('멈췄다가 놓으면 0', () => expect(releaseVelocity([{ t: 0, y: 0 }, { t: 50, y: 50 }], 200)).toBe(0))
    it('기록이 하나뿐이면 0', () => expect(releaseVelocity([{ t: 0, y: 0 }], 0)).toBe(0))
  })

  describe('springStep (스프링: 출렁이지 않고 부드럽게 멈춘다)', () => {
    const run = (x: number, v: number, target: number) => {
      let max = x
      let t = 0
      while (!settled(x, v, target) && t < 5) {
        ;({ x, v } = springStep(x, v, target, 1 / 60))
        max = Math.max(max, x)
        t += 1 / 60
      }
      return { x, max, t }
    }
    it('놓는 순간의 손가락 속도를 그대로 이어받는다', () =>
      expect(Math.abs(springStep(0, 1500, 1700, 1e-4).v - 1500)).toBeLessThan(10))
    it('멈춘 채 시작해도 약 1.2초 만에 닿고, 넘치지 않는다', () => {
      const r = run(0, 0, 1700)
      expect(Math.abs(r.x - 1700)).toBeLessThan(0.5)
      expect(r.max).toBeLessThanOrEqual(1700)
      expect(r.t).toBeGreaterThan(1)
      expect(r.t).toBeLessThan(1.5)
    })
    it('세게 밀어도 넘치지 않는다', () => expect(run(0, 6000, 1700).max).toBeLessThanOrEqual(1700))
    it('반대로 가던 중에 잡아 돌려도 제자리에 닿는다', () => expect(Math.abs(run(800, -2000, 0).x)).toBeLessThan(0.5))
  })

  it('rubberband: 끝을 넘으면 갈수록 덜 따라온다', () => {
    expect(rubberband(0, 844)).toBe(0)
    expect(rubberband(100, 844)).toBeGreaterThan(0)
    expect(rubberband(100, 844)).toBeLessThan(100)
    expect(rubberband(400, 844) - rubberband(300, 844)).toBeLessThan(rubberband(100, 844))
    expect(rubberband(-100, 844)).toBeCloseTo(-rubberband(100, 844))
  })
})
