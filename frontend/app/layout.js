import '../shared/styles/globals.scss'
import QueryProvider from '../shared/providers/QueryProvider'
import MockProvider from '../shared/providers/MockProvider'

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
