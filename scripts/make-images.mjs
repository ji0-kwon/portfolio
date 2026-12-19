// 지영님 원본 그림(자료/사이트_이미지, Git 제외)을 웹용 WebP로 줄여 public/images에 넣는다.
// 실행: node scripts/make-images.mjs
import sharp from 'sharp'
import { stat } from 'node:fs/promises'

const SRC = '자료/사이트_이미지'
const OUT = 'public/images'

const jobs = [
  { from: '배경.png', to: 'sea.webp', width: 2400, quality: 78 },
  // 휴대폰(세로 화면)용: 글 뒤가 진한 바다가 되도록 왼쪽 세로 조각을 잘라 쓴다
  { from: '배경.png', to: 'sea-phone.webp', crop: { left: 500, top: 0, width: 760, height: 1520 }, width: 760, quality: 78 },
  // 엎드린 서퍼(첫 화면), 파도 뒤 서서 타는 서퍼, Contact 옆 보드를 세운 뒷모습 (12/19 긴 머리 서퍼로 바꿈, 지영님 그림)
  { from: '서퍼-엎드린.png', to: 'surfer-paddle.webp', width: 900, quality: 82, trim: true },
  { from: '서퍼-타는.png', to: 'surfer-ride.webp', width: 900, quality: 82, trim: true },
  { from: '서퍼-서있는.png', to: 'surfer-stand.webp', width: 480, quality: 82, trim: true },
  // 해변: 위는 바다, 아래는 모래. 장면 끝에 아래에서 올라와 About의 모래로 이어진다
  { from: '배경-모래사장.png', to: 'shore.webp', width: 2400, quality: 78 },
  { from: '배경-모래사장.png', to: 'shore-phone.webp', crop: { left: 500, top: 0, width: 760, height: 1520 }, width: 760, quality: 78 },
]

for (const job of jobs) {
  let img = sharp(`${SRC}/${job.from}`)
  if (job.trim) img = sharp(await img.trim().toBuffer())
  if (job.crop) img = img.extract(job.crop)
  const info = await img
    .resize({ width: job.width, withoutEnlargement: true })
    .webp({ quality: job.quality, alphaQuality: 90 })
    .toFile(`${OUT}/${job.to}`)
  const { size } = await stat(`${OUT}/${job.to}`)
  console.log(`${job.to}: ${info.width}×${info.height}, ${Math.round(size / 1024)}KB`)
}
