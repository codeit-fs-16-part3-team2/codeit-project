'use client'

import Link from 'next/link'
import { useEffect, useRef } from 'react'
import styles from './PurchaseResult.module.scss'

function PurchaseRecovery({ recovery, onClose, onRefresh }) {
  if (!recovery) {
    return <p className={styles.summary} role="status">현재 잔액과 수량을 확인하는 중이에요.</p>
  }

  if (recovery.error) {
    return (
      <>
        <p className={styles.summary} role="alert">{recovery.error}</p>
        <button type="button" className={styles.link} onClick={onRefresh}>현재 정보 다시 확인하기</button>
      </>
    )
  }

  return (
    <>
      <p className={styles.summary} role="status">
        현재 잔액 {recovery.pointBalance.toLocaleString('ko-KR')} P · 이 카드 보유 {recovery.visibleQuantity}장 · 판매 잔여 {recovery.remainingQuantity}장
      </p>
      <button type="button" className={styles.link} onClick={onClose}>판매 상세로 돌아가기</button>
    </>
  )
}

export default function PurchaseResult({ card, result, onClose, onRefresh }) {
  const headingRef = useRef(null)
  const { data, error, recovery } = result
  const outcomeUnknown = result.outcome === 'unknown'
  const canReturnToDetail = !outcomeUnknown || (Boolean(recovery) && !recovery.error)
  const quantity = data?.quantity ?? result.quantity

  useEffect(() => {
    window.scrollTo(0, 0)
    headingRef.current?.focus({ preventScroll: true })
  }, [])

  return (
    <main className={styles.result}>
      <button type="button" className={styles.back} aria-label="판매 상세로 돌아가기" disabled={!canReturnToDetail} onClick={onClose}>
        <picture>
          <source media="(min-width: 744px)" srcSet="/marketplace/purchase-result-close.svg" />
          <img src="/marketplace/detail-back.svg" alt="" />
        </picture>
      </button>
      <div className={styles.content}>
        <h1 ref={headingRef} tabIndex={-1}>
          {outcomeUnknown
            ? '구매 결과를 확인하지 못했어요'
            : <>구매 <span className={data ? styles.success : styles.failure}>{data ? '성공' : '실패'}</span></>}
        </h1>
        {outcomeUnknown ? (
          <>
            <p className={styles.message}>다시 구매하기 전에 현재 잔액과 보유 수량을 확인해 주세요.</p>
            <PurchaseRecovery recovery={recovery} onClose={onClose} onRefresh={onRefresh} />
          </>
        ) : (
          <>
            <p className={styles.message}>
              [{card.grade} | {card.name}] {quantity}장 구매에 {data ? '성공했습니다!' : '실패했습니다.'}
            </p>
            <p className={styles.summary}>
              {data
                ? `결제 ${data.totalPrice.toLocaleString('ko-KR')} P · 잔액 ${data.buyerPointBalance.toLocaleString('ko-KR')} P · 판매 잔여 ${data.listingRemainingQuantity}장`
                : error.message}
            </p>
            <Link className={styles.link} href={data ? '/my-gallery' : '/marketplace'}>
              {data ? '마이갤러리에서 확인하기' : '마켓플레이스로 돌아가기'}
            </Link>
          </>
        )}
      </div>
    </main>
  )
}
