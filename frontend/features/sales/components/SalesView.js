'use client'

import Link from 'next/link'
import { useSales } from '../hooks/useSales'
import SalesCard from './SalesCard'
import styles from './SalesView.module.scss'

// 내 판매 등록과 내가 보낸 교환 제안 목록을 보여준다.
export default function SalesView() {
  const { data, isPending, isError, isFetching, refetch } = useSales()

  return (
    <main className={styles.page}>
      <h1 className={styles.title}>나의 판매 포토카드</h1>

      <section aria-label="내 판매 목록" aria-busy={isFetching}>
        {isPending ? (
          <p className={styles.state} role="status">판매 목록을 불러오고 있어요.</p>
        ) : isError && !data ? (
          <div className={styles.state} role="alert">
            <p>판매 목록을 불러오지 못했어요.</p>
            <button type="button" onClick={() => refetch()} disabled={isFetching}>다시 불러오기</button>
          </div>
        ) : (
          <>
            {isError && (
              <div className={styles.refreshError} role="alert">
                <span>목록을 새로 불러오지 못했어요. 아래는 이전에 받아둔 내용입니다.</span>
                <button type="button" onClick={() => refetch()} disabled={isFetching}>다시 불러오기</button>
              </div>
            )}

            {data.items.length === 0 ? (
              <div className={styles.state}>
                <p>아직 판매 중인 포토카드가 없어요.</p>
                <Link href="/my-gallery">마이 갤러리에서 판매하기</Link>
              </div>
            ) : (
              <ul className={styles.grid}>
                {data.items.map((item) => (
                  <li key={item.offerId ?? item.listingId}>
                    <SalesCard item={item} />
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </section>
    </main>
  )
}
