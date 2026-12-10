import '../shared/styles/globals.scss'
import QueryProvider from '../shared/providers/QueryProvider'
import MockProvider from '../shared/providers/MockProvider'

// 배포된 사이트 주소다. 공유 미리보기의 이미지와 주소를 절대 주소로 만들 때 쓴다. 
const siteUrl = 'https://codeit-project-psi.vercel.app'

// 모든 페이지가 같이 쓰는 기본 제목이다.
export const metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: '최애의포토',
    template: '%s | 최애의포토',
  },
}

export default function RootLayout({ children }) {
  return (
    <html lang="ko">
      <body>
        <MockProvider>
          <QueryProvider>{children}</QueryProvider>
        </MockProvider>
      </body>
    </html>
  )
}
