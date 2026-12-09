import Link from 'next/link'
import styles from './SalesCard.module.scss'

const statusLabels = {
  ACTIVE: '판매 중',
  PENDING: '교환 대기 중',
  SOLD_OUT: '품절',
  CANCELED: '판매 취소',
}

// 판매 등록 한 건 또는 내가 보낸 교환 제안 한 건을 보여준다.
export default function SalesCard({ item }) {
  const { card, method, status, quantity, canceledAt, listingId } = item
  const quantityLabel = method === 'EXCHANGE' ? '교환 대기 수량' : '판매 수량'

  return (
    <article className={styles.card}>
      <div className={styles.imageContainer}>
        <img className={styles.image} src={card.imageUrl} alt={card.name} />
      </div>

      <h2 className={styles.name} title={card.name}>{card.name}</h2>

      <div className={styles.attributes}>
        <span>{card.grade}</span>
        <span>{card.genre}</span>
      </div>

      <p className={styles.status} data-status={status}>{statusLabels[status]}</p>

      <dl className={styles.details}>
        <div>
          <dt>{quantityLabel}</dt>
          <dd>{quantity.toLocaleString('ko-KR')}장</dd>
        </div>
        {canceledAt && (
          <div>
            <dt>취소 시각</dt>
            <dd>{new Date(canceledAt).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' })}</dd>
          </div>
        )}
      </dl>

      <Link href={`/marketplace/${listingId}`} className={styles.link}>판매 상세 보기</Link>
    </article>
  )
}
