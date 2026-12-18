/** 2D 캔버스에 그리는 것: 서퍼 뒤 물자국과 해변으로 쓸려 내려가는 거품. 브라우저에서만 쓴다. */
import type { Drop } from './wake'
import { PAINT_ASPECT, STRIP_RES } from './waveStrips'

/** 부드러운 흰 점 하나 (물자국·거품에 같이 쓴다) */
export function makeDot(): HTMLCanvasElement {
  const dot = document.createElement('canvas')
  dot.width = dot.height = 32
  const g = dot.getContext('2d')!
  const grad = g.createRadialGradient(16, 16, 3, 16, 16, 16)
  grad.addColorStop(0, '#fffffff0')
  grad.addColorStop(0.55, '#ffffffb0')
  grad.addColorStop(1, '#ffffff00')
  g.fillStyle = grad
  g.fillRect(0, 0, 32, 32)
  return dot
}

/** 캔버스 크기를 화면 크기 × 배수에 맞추고, 그릴 때는 화면 px로 쓸 수 있게 한다 */
export function fitCanvas(canvas: HTMLCanvasElement, width: number, height: number, scale: number) {
  const w = Math.round(width * scale)
  const h = Math.round(height * scale)
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w
    canvas.height = h
  }
  canvas.getContext('2d')?.setTransform(scale, 0, 0, scale, 0, 0)
}

/** 쓸려 내려가는 거품 캔버스의 높이 (화면 높이 비율). 아래 끝이 거품 앞선 */
export const WASH_HEIGHT = 0.36

/**
 * 해변 그림의 거품 결(wave-foam.webp, 흑백)을 돌려 눕혀, 앞선이 아래(모래 쪽)를 향한 흰 거품 띠로 미리 그린다.
 * 크기는 해변 그림과 같게 맞추고, 화면이 띠보다 넓으면 거울처럼 이어 붙인다. 앞선은 살짝 출렁이게 한다.
 */
export function paintWash(canvas: HTMLCanvasElement, strip: HTMLImageElement, width: number, height: number) {
  const g = canvas.getContext('2d', { willReadFrequently: true })
  if (!g || !strip.naturalWidth) return
  const W = canvas.width
  const H = canvas.height
  g.setTransform(1, 0, 0, 1, 0, 0)
  g.clearRect(0, 0, W, H)
  // 해변 그림 높이 1단위가 화면에서 몇 px인지 (cover로 깔리므로 넓은 화면은 가로에 맞춰진다)
  const unit = Math.max(height, width / PAINT_ASPECT) * (W / width)
  const k = unit / STRIP_RES
  const depth = strip.naturalWidth
  const side = strip.naturalHeight
  // 띠의 앞선 쪽 끝 3%는 원래 비워 두었다 (scripts/make-wave-textures.mjs). 그만큼 내려 앞선을 캔버스 아래 끝에 맞춘다
  const shift = 0.03 * STRIP_RES * k
  for (let i = 0; i * side * k < W; i++) {
    const flip = i % 2 === 1
    // 그림 가로(깊이) → 캔버스 세로, 그림 세로(옆) → 캔버스 가로
    g.setTransform(0, k, flip ? -k : k, 0, flip ? (i + 1) * side * k : i * side * k, H - depth * k + shift)
    g.drawImage(strip, 0, 0)
  }
  g.setTransform(1, 0, 0, 1, 0, 0)
  const img = g.getImageData(0, 0, W, H)
  const src = new Uint8ClampedArray(img.data)
  const out = img.data
  const amp = H * 0.06
  for (let x = 0; x < W; x++) {
    const u = x / W
    const off = Math.round(amp * (0.5 + 0.35 * Math.sin(u * 7.3 + 1) + 0.15 * Math.sin(u * 19.1)))
    for (let y = 0; y < H; y++) {
      const sy = y + off
      const grey = sy < H ? src[(sy * W + x) * 4] : 0
      // 위쪽(바다 쪽)은 옅게 풀어 준다
      const top = Math.min(1, y / (H * 0.35))
      const o = (y * W + x) * 4
      out[o] = 246
      out[o + 1] = 248
      out[o + 2] = 246
      out[o + 3] = grey * 0.95 * top
    }
  }
  g.putImageData(img, 0, 0)
}

/** 물자국 점과, 쉬는 동안 보드 둘레에 퍼지는 물결 고리를 그린다 */
export function drawWake(
  canvas: HTMLCanvasElement,
  width: number,
  height: number,
  drops: Drop[],
  ring: { x: number; y: number; size: number; strength: number; time: number },
  dot: HTMLCanvasElement,
) {
  const g = canvas.getContext('2d')
  if (!g) return
  g.clearRect(0, 0, width, height)
  for (const d of drops) {
    const k = d.age / d.life
    const z = d.size * (1 + k * 1.6)
    g.globalAlpha = (1 - k) * 0.6
    g.drawImage(dot, d.x - z / 2, d.y - z / 2, z, z * 0.75)
  }
  if (ring.strength > 0.05) {
    g.strokeStyle = '#fff'
    g.lineWidth = 1.5
    for (let i = 0; i < 3; i++) {
      const k = (ring.time * 0.22 + i / 3) % 1
      g.globalAlpha = ring.strength * (1 - k) * Math.min(1, k * 5) * 0.28
      g.beginPath()
      g.ellipse(ring.x, ring.y, ring.size * (0.45 + k * 0.42), ring.size * (0.2 + k * 0.22), 0.42, 0, Math.PI * 2)
      g.stroke()
    }
  }
  g.globalAlpha = 1
}
