import '../shared/styles/globals.scss'
import QueryProvider from '../shared/providers/QueryProvider'
import MockProvider from '../shared/providers/MockProvider'

// 모든 페이지가 같이 쓰는 기본 제목이다.
export const metadata = {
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
