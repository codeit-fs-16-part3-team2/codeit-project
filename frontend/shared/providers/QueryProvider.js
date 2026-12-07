'use client'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { setAuthRequiredHandler } from '@/shared/api/client'
import { queryKeys } from '@/shared/queryKeys'

let browserQueryClient

async function handleAuthRequired(queryClient) {
  const publicPaths = ['/', '/login', '/signup']
  const isPublicPage = publicPaths.includes(window.location.pathname)

  if (isPublicPage) {
    const queryCache = queryClient.getQueryCache()
    const meQuery = queryCache.find({ queryKey: queryKeys.me, exact: true })
    const memberQueries = queryCache.findAll({ queryKey: queryKeys.member })

    // 데이터 없는 내 정보 조회만 있다면 정상적인 비로그인 확인입니다.
    // 다른 회원 쿼리나 이전 회원 데이터가 남아 있으면 정리합니다.
    const hasMemberState = memberQueries.some(
      (query) => query !== meQuery || query.state.data !== undefined,
    )

    if (!hasMemberState) {
      return
    }
  }

  // 먼저 진행 중인 조회를 취소하고, 그다음 회원 캐시를 제거합니다.
  await queryClient.cancelQueries({ queryKey: queryKeys.member })
  queryClient.removeQueries({ queryKey: queryKeys.member })

  // 정리 중 공개 화면으로 이동했다면 그 화면을 유지합니다.
  if (!publicPaths.includes(window.location.pathname)) {
    window.location.replace('/login')
  }
}

function getQueryClient() {
  if (typeof window === 'undefined') {
    return new QueryClient()
  }

  if (!browserQueryClient) {
    browserQueryClient = new QueryClient()
    const queryClient = browserQueryClient
    let authRequiredPromise = null

    // 자식 화면에서 API를 호출하기 전에 브라우저의 핸들러를 등록합니다.
    setAuthRequiredHandler(() => {
      // 동시에 인증 오류가 발생해도 같은 정리 작업을 기다립니다.
      if (!authRequiredPromise) {
        authRequiredPromise = handleAuthRequired(queryClient).finally(() => {
          // 작업이 끝나거나 실패해도 다음 인증 오류를 처리할 수 있습니다.
          authRequiredPromise = null
        })
      }

      return authRequiredPromise
    })
  }

  return browserQueryClient
}

export default function QueryProvider({ children }) {
  return (
    <QueryClientProvider client={getQueryClient()}>
      {children}
    </QueryClientProvider>
  )
}
