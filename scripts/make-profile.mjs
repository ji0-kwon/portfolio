// About 프로필 사진(세로 3:4)을 만든다. 실행: node scripts/make-profile.mjs   (원본은 자료/profile.JPG, Git 제외)
// 원본은 머리 위 여백이 거의 없어서, 원본 맨 윗줄 배경색을 위로 늘려 붙인 뒤 위에서부터 자른다 (아래 어깨 쪽이 잘림).
// - profile.webp     450×600: PC (글 높이에 맞춘 사진, 화면에서 폭 약 130~200px의 2배 이상)
// - profile-lg.webp 1050×1400: 휴대폰에서 폭을 꽉 채울 때 (390px 화면 폭 350의 3배)
import sharp from 'sharp'
import { stat } from 'node:fs/promises'

const SRC = '자료/profile.JPG'
const OUT = 'public/images'
const HEADROOM = 300 // 원본 픽셀 기준으로 위에 붙이는 배경 높이

const { width: W, height: H } = await sharp(SRC).rotate().metadata()
// 맨 윗줄을 옆으로 부드럽게 흐려서 늘린다: 이음매 색이 원본과 같고 줄무늬가 없다
const top = await sharp(SRC).rotate().extract({ left: 0, top: 0, width: W, height: 12 }).blur(40).raw().toBuffer({ resolveWithObject: true })
const ch = top.info.channels
const row = Buffer.from(top.data.subarray(0, W * ch))
const fill = await sharp(row, { raw: { width: W, height: 1, channels: ch } }).resize(W, HEADROOM, { fit: 'fill' }).png().toBuffer()
const photo = await sharp(SRC).rotate().png().toBuffer()
const tall = await sharp({ create: { width: W, height: H + HEADROOM, channels: 3, background: '#e0dcdc' } })
  .composite([{ input: fill, top: 0, left: 0 }, { input: photo, top: HEADROOM, left: 0 }])
  .png()
  .toBuffer()

for (const [name, w, h, quality] of [['profile.webp', 450, 600, 82], ['profile-lg.webp', 1050, 1400, 78]]) {
  const file = `${OUT}/${name}`
  await sharp(tall).resize(w, h, { fit: 'cover', position: 'top' }).webp({ quality }).toFile(file)
  console.log(file, w, h, `${Math.round((await stat(file)).size / 1024)}KB`)
}
