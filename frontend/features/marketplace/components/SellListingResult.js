'use client'

import Link from 'next/link'
import { useEffect, useRef } from 'react'
import { skipToken, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMe } from '@/features/auth/hooks/useMe'
import { queryKeys } from '@/shared/queryKeys'
import styles from './SellListingResult.module.scss'

// 현재 회원의 등록 결과를 보여주고 실패한 경우 같은 입력으로 돌아갈 수 있게 한다.
export default function SellListingResult({ outcome }) {
  const { me } = useMe()
  const queryClient = useQueryClient()
  const headingRef = useRef(null)
  const { data } = useQuery({
    queryKey: queryKeys.listings.registration,
    queryFn: skipToken,
  })
  const result = data?.memberId === me?.id && data?.outcome === outcome ? data : null
  const isSuccess = outcome === 'success'

  // 결과가 열렸을 때 제목에 초점을 옮겨 화면 전환을 알려준다.
  useEffect(function focusResultHeading() {
    headingRef.current?.focus({ preventScroll: true })
  }, [])

  // 재시도 링크를 누르면 모달이 열릴 때 직전 입력을 한 번 복원하도록 표시한다.
  function handleRetry() {
    if (!result?.draft) return

    queryClient.setQueryData(queryKeys.listings.registration, { ...result, retryRequested: true })
  }

  return (
    <main className={styles.result}>
      <div className={styles.content}>
        <Link href="/marketplace" className={styles.close} aria-label="마켓플레이스로 돌아가기">
          <picture>
            <source media="(min-width: 768px)" srcSet="/marketplace/purchase-result-close.svg" />
            <img src="/marketplace/detail-back.svg" width="24" height="24" alt="" />
          </picture>
        </Link>
        <h1 ref={headingRef} tabIndex={-1}>
          판매 등록{' '}
          {result && !result.outcomeUnknown
            ? <span className={isSuccess ? styles.success : styles.failure}>{isSuccess ? '성공' : '실패'}</span>
            : '결과'}
        </h1>
        {result ? (
          <>
            {!result.outcomeUnknown && (
              <p className={styles.message}>
                [{result.card.grade} | {result.card.name}] {result.quantity.toLocaleString('ko-KR')}장 판매 등록에 {isSuccess ? '성공했어요!' : '실패했어요.'}
              </p>
            )}
            {result.message && <p className={styles.summary}>{result.message}</p>}
          </>
        ) : (
          <p className={styles.message}>확인할 수 있는 판매 등록 결과가 없어요.</p>
        )}
        <div className={styles.actions}>
          {result?.draft && (
            <Link href="/marketplace/sell" replace onNavigate={handleRetry}>다시 시도하기</Link>
          )}
          <Link href="/marketplace" replace>마켓플레이스로 돌아가기</Link>
        </div>
      </div>
    </main>
  )
}
