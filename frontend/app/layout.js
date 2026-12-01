import '../shared/styles/globals.scss'
import QueryProvider from '../shared/providers/QueryProvider'

export default function RootLayout({ children }) {
  return (
    <html lang="ko">
      <body>
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  )
}
