import Link from 'next/link'
import { useEffect, useRef } from 'react'
import resultStyles from './PurchaseResult.module.scss'
import styles from './SentOffers.module.scss'

// 교환 제시 성공·실패를 판매 상세와 같은 주소에서 별도 화면으로 보여준다.
export default function ExchangeOfferResult({ result, onClose }) {
  const titleRef = useRef(null)
  const succeeded = Boolean(result.data)
  const outcomeUnknown = result.outcome === 'unknown'

  // 결과 화면을 열면 제목에 초점을 두어 키보드와 화면 낭독기로 바로 확인할 수 있게 한다.
  useEffect(() => {
    window.scrollTo(0, 0)
    titleRef.current?.focus()
  }, [])

  return (
    <main className={resultStyles.result}>
      <button type="button" className={resultStyles.back} aria-label="판매 상세로 돌아가기" onClick={onClose}>
        <picture>
          <source media="(min-width: 744px)" srcSet="/marketplace/purchase-result-close.svg" />
          <img src="/marketplace/detail-back.svg" alt="" />
        </picture>
      </button>
      <div className={resultStyles.content}>
        <h1 ref={titleRef} tabIndex={-1}>
          {outcomeUnknown ? '교환 제시 결과를 확인하지 못했어요' : (
            <>교환 제시 <span className={succeeded ? resultStyles.success : resultStyles.failure}>{succeeded ? '성공' : '실패'}</span></>
          )}
        </h1>
        {!outcomeUnknown && (
          <p className={resultStyles.message}>
            {succeeded ? '포토카드 교환 제시에 성공했습니다!' : '포토카드 교환 제시에 실패했습니다.'}
          </p>
        )}
        {result.error && <p className={resultStyles.summary}>{result.error.message}</p>}
        {outcomeUnknown ? (
          <button type="button" className={resultStyles.link} onClick={onClose}>보낸 목록 확인하기</button>
        ) : (
          <Link className={`${resultStyles.link} ${styles.resultLink}`} href={succeeded ? '/my-sales' : '/marketplace'}>
            {succeeded ? '나의 판매 포토카드에서 확인하기' : '마켓플레이스로 돌아가기'}
          </Link>
        )}
      </div>
    </main>
  )
}
