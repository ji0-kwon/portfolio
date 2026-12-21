// 케이스 상세 페이지 그림을 만든다: 자료/ 의 PNG → public/images/cases/ 의 WebP
// 실행: node scripts/make-case-images.mjs (한 케이스만: node scripts/make-case-images.mjs steply)
// 근거와 출처는 docs/작업메모.md "이미지 후보"에 있다.
import sharp from 'sharp'
import { mkdirSync } from 'node:fs'

const OUT = 'public/images/cases'
const X = '자료/꺼낸_이미지'
const SW = '자료/스틸스팟_원본' // Figma 와이어프레임 (지영님 작업)
const LR = '자료/라스트원_원본' // Higgsfield로 만든 장면 원본
const scene = id => `${LR}/hf_${id}.png`
const ST = '자료/Steply_원본' // 지영님이 넣은 배포 화면 캡처와 캐릭터 (2026-12-22)
// 긴 휴대폰 화면은 한 화면 높이(780×1688)로 잘라 캐러셀 칸 높이를 맞춘다
const phoneTop = { left: 0, top: 0, width: 780, height: 1688 }

const jobs = [
  // 스틸스팟
  ['stillspot/home-map', `${X}/스틸스팟/s1-home-top.png`, 660],
  ['stillspot/home-before', `${X}/스틸스팟/s4-home-before.png`, 640],
  ['stillspot/home-search', `${X}/스틸스팟/s4-home-after2.png`, 640],
  ['stillspot/detail-before', `${X}/스틸스팟/s5-detail-before.png`, 720],
  // 고친 후 상세: 위 빈칸과 아래 배포 서비스 배지를 잘라 낸다
  ['stillspot/detail-after', `${X}/스틸스팟/s5-detail-after.png`, 720, { left: 0, top: 150, width: 1156, height: 2650 }],
  ['stillspot/flow-1', `${X}/스틸스팟/s6-flow1.png`, 720],
  ['stillspot/flow-2', `${X}/스틸스팟/s6-flow2.png`, 720],
  ['stillspot/flow-3', `${X}/스틸스팟/s6-flow3.png`, 720],
  ['stillspot/flow-4', `${X}/스틸스팟/s6-flow4.png`, 720],
  ['stillspot/wire-home', `${SW}/홈화면.png`, 720],
  ['stillspot/wire-search', `${SW}/작품명 검색했을 때.png`, 720],
  ['stillspot/wire-spot', `${SW}/촬영지 선택했을 때.png`, 720],
  // 라스트원
  ['lastone/cover-1', `${X}/라스트원/l1-a.png`, 752],
  ['lastone/cover-2', `${X}/라스트원/l1-b.png`, 752],
  ['lastone/cover-3', `${X}/라스트원/l1-c.png`, 752],
  ['lastone/app-title', `${X}/라스트원/l2-title.png`, 720],
  ['lastone/app-card', `${X}/라스트원/l2-card.png`, 720],
  ['lastone/zone', `${X}/라스트원/l7-zone.png`, 480],
  ['lastone/story', `${X}/라스트원/l8-story.png`, 1200],
  ['lastone/round2-old', `${X}/라스트원/라운드2_예전편집본.png`, 480],
  ['lastone/round2-final', `${X}/라스트원/라운드2_최종본.png`, 480],
  ['lastone/fill-before', `${X}/라스트원/l7-x.png`, 720],
  ['lastone/fill-after', `${X}/라스트원/l7-y.png`, 720],
  // 게임에 적용된 영상의 장면만 (작업메모: 1126_0218, 1126_1502)
  ['lastone/scene-1', scene('20261126_021832_46ca9dab-e1b2-4e9f-af19-e3adc831918d'), 600],
  ['lastone/scene-2', scene('20261126_021832_e0c5f629-9872-4f50-8b3b-9d81e5e6309f'), 600],
  ['lastone/scene-3', scene('20261126_021833_00088175-e4d9-4fab-b4e5-ec79f9a063dc'), 600],
  ['lastone/scene-4', scene('20261126_021833_3a5a5a3c-69cb-4e8d-a08e-29c0dcea7019'), 600],
  ['lastone/scene-5', scene('20261126_021834_46a45f5d-9c43-45ee-94ef-d871a42819f1'), 600],
  ['lastone/scene-6', scene('20261126_150253_08ce9530-c191-4682-bfa0-4849c86d2ecf'), 600],
  // Steply
  ['steply/home', `${ST}/화면/01-첫화면.png`, 720],
  ['steply/list', `${ST}/화면/02-목록.png`, 720, phoneTop],
  ['steply/detail', `${ST}/화면/03-상세.png`, 720, phoneTop],
  ['steply/saved', `${ST}/화면/04-내목록.png`, 720],
  ['steply/signup', `${ST}/화면/06-가입.png`, 720],
  ['steply/list-pc', `${ST}/화면/05-목록-PC.png`, 1600],
  ['steply/char-default', `${ST}/캐릭터/캐릭터-기본.png`, 480],
  ['steply/char-happy', `${ST}/캐릭터/캐릭터-기쁨.png`, 480],
  // 생각중만 가로로 길어서 가운데를 정사각형으로 자른다 (물음표와 몸이 다 들어감)
  ['steply/char-thinking', `${ST}/캐릭터/캐릭터-생각중.png`, 480, { left: 304, top: 0, width: 1792, height: 1792 }],
  ['steply/char-encouraging', `${ST}/캐릭터/캐릭터-응원.png`, 480],
  ['steply/char-sleepy', `${ST}/캐릭터/캐릭터-졸림.png`, 480],
  ['steply/char-surprised', `${ST}/캐릭터/캐릭터-놀람.png`, 480],
  ['steply/char-sheet', `${ST}/캐릭터/캐릭터시트.png`, 1200],
]

const only = process.argv[2]
const todo = only ? jobs.filter(([name]) => name.startsWith(`${only}/`)) : jobs
for (const dir of new Set(todo.map(([name]) => name.split('/')[0]))) {
  mkdirSync(`${OUT}/${dir}`, { recursive: true })
}

for (const [name, src, width, crop] of todo) {
  let img = sharp(src)
  if (crop) img = img.extract(crop)
  const info = await img.resize({ width, withoutEnlargement: true }).webp({ quality: 80 }).toFile(`${OUT}/${name}.webp`)
  console.log(`${name}.webp ${info.width}×${info.height} ${Math.round(info.size / 1024)}KB`)
}
