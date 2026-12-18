import type { Metadata } from 'next'
import { Instrument_Serif } from 'next/font/google'
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css'
import './globals.css'

const serif = Instrument_Serif({
  weight: '400',
  style: ['normal', 'italic'],
  subsets: ['latin'],
  variable: '--font-serif',
})

// 브라우저 탭과 링크를 공유했을 때 보이는 이름·소개. 소개 문장은 brand.md의 한 줄 소개 그대로
const NAME = '권지영 · Product Designer'
const ONE_LINE = 'AI와 함께 만들고, 기준은 직접 정하는 프로덕트 디자이너'

export const metadata: Metadata = {
  title: { default: NAME, template: '%s · 권지영' },
  description: ONE_LINE,
  openGraph: { title: NAME, description: ONE_LINE, locale: 'ko_KR', type: 'website' },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className={serif.variable} data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  )
}
