'use client'

import Link from 'next/link'
import { useEffect, useRef } from 'react'
import styles from './PurchaseResult.module.scss'

export default function PurchaseResult({ card, result, onClose }) {
  const headingRef = useRef(null)
  const { data, error } = result
  const quantity = data?.quantity ?? result.quantity

  useEffect(() => {
    window.scrollTo(0, 0)
    headingRef.current?.focus({ preventScroll: true })
  }, [])

  return (
    <main className={styles.result}>
      <button type="button" className={styles.back} aria-label="판매 상세로 돌아가기" onClick={onClose}>
        <picture>
          <source media="(min-width: 744px)" srcSet="/marketplace/purchase-result-close.svg" />
          <img src="/marketplace/detail-back.svg" alt="" />
        </picture>
      </button>
      <div className={styles.content}>
        <h1 ref={headingRef} tabIndex={-1}>
          구매 <span className={data ? styles.success : styles.failure}>{data ? '성공' : '실패'}</span>
        </h1>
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
      </div>
    </main>
  )
}
