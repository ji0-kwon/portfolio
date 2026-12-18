/** 2D 캔버스에 그리는 것: 서퍼 뒤 물자국. 브라우저에서만 쓴다. */
import type { Drop } from './wake'

/** 부드러운 흰 점 하나 (물자국에 쓴다) */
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
