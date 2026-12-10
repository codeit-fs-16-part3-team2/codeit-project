'use client'

import { useState } from 'react'
import Link from 'next/link'
import tile from '@/shared/components/PhotoCardTile.module.scss'
import styles from './SalesCard.module.scss'

const gradeStyles = {
  COMMON: tile.common,
  RARE: tile.rare,
  'SUPER RARE': tile.superRare,
  LEGENDARY: tile.legendary,
}

const statusLabels = {
  ACTIVE: '판매 중',
  PENDING: '교환 제안 대기 중',
  SOLD_OUT: '품절',
  CANCELED: '판매 취소',
}

export default function SalesCard({ item, imageLoading = 'lazy' }) {
  const [failedImage, setFailedImage] = useState(null)
  const { card, method, status, quantity, canceledAt, listingId } = item
  const soldOut = status === 'SOLD_OUT'
  const quantityLabel = method === 'EXCHANGE' ? '교환 수량' : '잔여'

  return (
    <Link href={`/marketplace/${listingId}`} className={tile.card}>
      <div className={tile.imageContainer}>
        {failedImage === card.imageUrl || !card.imageUrl ? (
          <div className={tile.imageFallback}>이미지를 불러올 수 없어요</div>
        ) : (
          <img
            src={card.imageUrl}
            alt=""
            width="360"
            height="270"
            loading={imageLoading}
            decoding="async"
            className={tile.image}
            onError={() => setFailedImage(card.imageUrl)}
          />
        )}
        {soldOut ? (
          <div className={tile.soldOutOverlay} role="img" aria-label={statusLabels[status]}>
            <span className={tile.soldOutStamp} aria-hidden="true">SOLD<br />OUT</span>
          </div>
        ) : (
          <span className={styles.badge} data-status={status}>{statusLabels[status]}</span>
        )}
      </div>

      <h2 className={tile.name} title={card.name}>{card.name}</h2>
      <div className={tile.attributes}>
        <span className={gradeStyles[card.grade]}>{card.grade}</span>
        <span className={tile.genre} title={card.genre}>{card.genre}</span>
      </div>

      <dl className={tile.details}>
        <div><dt>최저가</dt><dd>{card.minimumPrice.toLocaleString('ko-KR')} P</dd></div>
        <div><dt>{quantityLabel}</dt><dd>{quantity.toLocaleString('ko-KR')}</dd></div>
        {canceledAt && (
          <div className={styles.canceled}>
            <dt>취소 시각</dt>
            <dd><time dateTime={canceledAt}>{new Date(canceledAt).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' })}</time></dd>
          </div>
        )}
      </dl>
      <p className={tile.brand} aria-hidden="true">최애<span>의</span>포토</p>
    </Link>
  )
}
