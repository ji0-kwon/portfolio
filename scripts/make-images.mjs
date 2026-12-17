// 지영님 원본 그림(자료/사이트_이미지, Git 제외)을 웹용 WebP로 줄여 public/images에 넣는다.
// 실행: node scripts/make-images.mjs
import sharp from 'sharp'
import { stat } from 'node:fs/promises'

const SRC = '자료/사이트_이미지'
const OUT = 'public/images'

const jobs = [
  { from: '배경.png', to: 'sea.webp', width: 2400, quality: 78 },
  { from: '배경.png', to: 'sea-small.webp', width: 1200, quality: 78 },
  { from: '서퍼.png', to: 'surfer-paddle.webp', width: 900, quality: 82, trim: true },
]

for (const job of jobs) {
  let img = sharp(`${SRC}/${job.from}`)
  if (job.trim) img = sharp(await img.trim().toBuffer())
  const info = await img
    .resize({ width: job.width, withoutEnlargement: true })
    .webp({ quality: job.quality, alphaQuality: 90 })
    .toFile(`${OUT}/${job.to}`)
  const { size } = await stat(`${OUT}/${job.to}`)
  console.log(`${job.to}: ${info.width}×${info.height}, ${Math.round(size / 1024)}KB`)
}
