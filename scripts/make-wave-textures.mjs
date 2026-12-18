// 파도에 입힐 무늬 띠 두 장을 지영님 그림에서 잘라 public/images에 넣는다. 자리는 lib/waveStrips.ts.
// 실행: node scripts/make-wave-textures.mjs   (원본 그림은 자료/사이트_이미지, Git 제외)
// - wave-band.webp: 바다 그림의 옅은 물빛 층 (가로 = 깊은 쪽 → 모래 쪽, 세로 = 옆)
// - wave-foam.webp: 해변 그림의 흰 거품 양 (흑백, 가로 = 파도 뒤 → 앞선, 세로 = 옆)
import sharp from 'sharp'
import { stat } from 'node:fs/promises'
import { BAND, FOAM, STRIP_RES, bandPoint, foamPoint } from '../lib/waveStrips.ts'

const SRC = '자료/사이트_이미지'
const OUT = 'public/images'

async function load(file) {
  const { data, info } = await sharp(`${SRC}/${file}`).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  const { width: W, height: H } = info
  /** 그림 좌표(높이 = 1) → [r, g, b] 0~1, 쌍선형. 그림 밖이면 null */
  return ([x, y]) => {
    const fx = x * H - 0.5, fy = y * H - 0.5
    if (fx < 0 || fy < 0 || fx > W - 1 || fy > H - 1) return null
    const x0 = Math.min(W - 2, Math.floor(fx)), y0 = Math.min(H - 2, Math.floor(fy))
    const tx = fx - x0, ty = fy - y0
    const out = [0, 0, 0]
    for (let c = 0; c < 3; c++) {
      const at = (xx, yy) => data[(yy * W + xx) * 3 + c] / 255
      const top = at(x0, y0) * (1 - tx) + at(x0 + 1, y0) * tx
      const bot = at(x0, y0 + 1) * (1 - tx) + at(x0 + 1, y0 + 1) * tx
      out[c] = top * (1 - ty) + bot * ty
    }
    return out
  }
}

const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

/** 1차원 가우스 흐림 (NaN은 건너뛴다) */
function blur1(arr, sigma) {
  const r = Math.ceil(sigma * 3), w = []
  for (let i = -r; i <= r; i++) w.push(Math.exp(-(i * i) / (2 * sigma * sigma)))
  return arr.map((_, i) => {
    let s = 0, n = 0
    for (let k = -r; k <= r; k++) {
      const v = arr[i + k]
      if (v === undefined || Number.isNaN(v)) continue
      s += v * w[k + r]; n += w[k + r]
    }
    return n ? s / n : NaN
  })
}

/** 2차원 흐림 (가로 W, 세로 H 격자) */
function blur2(grid, W, H, sigma) {
  const rows = []
  for (let j = 0; j < H; j++) rows.push(blur1(Array.from(grid.subarray(j * W, (j + 1) * W)), sigma))
  const out = new Float32Array(W * H)
  for (let i = 0; i < W; i++) {
    const col = blur1(rows.map((r) => r[i]), sigma)
    for (let j = 0; j < H; j++) out[j * W + i] = col[j]
  }
  return out
}

async function save(name, buf, W, H, channels, opts) {
  const info = await sharp(buf, { raw: { width: W, height: H, channels } }).webp(opts).toFile(`${OUT}/${name}`)
  const { size } = await stat(`${OUT}/${name}`)
  console.log(`${name}: ${info.width}×${info.height}, ${Math.round(size / 1024)}KB`)
}

// ── 물빛 띠 ──
{
  const sea = await load('배경.png')
  const [d0, d1] = BAND.depth, [s0, s1] = BAND.side
  const W = Math.round((d1 - d0) * STRIP_RES), H = Math.round((s1 - s0) * STRIP_RES)
  const buf = Buffer.alloc(W * H * 3)
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const p = sea(bandPoint(d0 + ((i + 0.5) / W) * (d1 - d0), s0 + ((j + 0.5) / H) * (s1 - s0)))
      if (!p) throw new Error(`물빛 띠가 그림 밖으로 나감: ${i},${j}`)
      if (p[0] - p[2] > 0.04) throw new Error(`물빛 띠에 모래가 들어감: ${i},${j}`)
      for (let c = 0; c < 3; c++) buf[(j * W + i) * 3 + c] = Math.round(p[c] * 255)
    }
  await save('wave-band.webp', buf, W, H, 3, { quality: 80 })
}

// ── 거품 띠 ──
{
  const shore = await load('배경-모래사장.png')
  const R = STRIP_RES
  const [a0, a1] = FOAM.depth, [b0, b1] = FOAM.side
  const W = Math.round((a1 - a0) * R), H = Math.round((b1 - b0) * R)
  const lo = new Float32Array(W * H), warm = new Float32Array(W * H)
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const p = shore(foamPoint(a0 + ((i + 0.5) / W) * (a1 - a0), b0 + ((j + 0.5) / H) * (b1 - b0)))
      if (!p) throw new Error(`거품 띠가 그림 밖으로 나감: ${i},${j}`)
      lo[j * W + i] = Math.min(...p)
      warm[j * W + i] = p[0] - p[2]
    }
  const around = blur2(lo, W, H, 0.02 * R)
  const buf = Buffer.alloc(W * H)
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const k = j * W + i, a = a0 + ((i + 0.5) / W) * (a1 - a0)
      // 흰 거품: 아주 밝거나(두꺼운 거품) 둘레 파란 물보다 확 밝다(가는 거품 줄). 모래처럼 누런 것은 뺀다
      const bright = ss(0.86, 0.93, lo[k])
      const lace = ss(0.1, 0.28, lo[k] - around[k]) * (1 - ss(0.6, 0.74, around[k]))
      const foam = Math.max(bright, lace) * (1 - ss(0.03, 0.07, warm[k]))
      // 띠 양 끝은 0으로 (화면에서 띠 밖은 끝 값이 늘어나 보이므로)
      buf[k] = Math.round(foam * ss(a0, a0 + 0.08, a) * (1 - ss(a1 - 0.03, a1, a)) * 255)
    }
  await save('wave-foam.webp', buf, W, H, 1, { lossless: true })
}
