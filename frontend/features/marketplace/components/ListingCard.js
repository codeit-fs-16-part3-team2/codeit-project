'use client'

import { useState } from 'react'
import Link from 'next/link'
import styles from '@/shared/components/PhotoCardTile.module.scss'

const gradeStyles = {
  COMMON: styles.common,
  RARE: styles.rare,
  'SUPER RARE': styles.superRare,
  LEGENDARY: styles.legendary,
}

export default function ListingCard({ listing, imageLoading = 'lazy' }) {
  const [imageFailed, setImageFailed] = useState(false)
  const { card, sellerNickname, unitPrice, remainingQuantity, status } = listing
  const soldOut = status === 'SOLD_OUT'

  return (
    <Link href={`/marketplace/${listing.id}`} className={styles.card}>
      <div className={styles.imageContainer}>
        {imageFailed ? (
          <div className={styles.imageFallback} role="img" aria-label={`${card.name} 이미지 없음`}>
            이미지를 불러올 수 없어요
          </div>
        ) : (
          <img
            src={card.imageUrl}
            alt={card.name}
            width="360"
            height="270"
            loading={imageLoading}
            decoding="async"
            className={styles.image}
            onError={() => setImageFailed(true)}
          />
        )}
        {soldOut && (
          <div className={styles.soldOutOverlay}>
            <span className={styles.soldOutStamp}>SOLD<br />OUT</span>
          </div>
        )}
      </div>
      <h2 className={styles.name} title={card.name}>{card.name}</h2>
      <div className={styles.metadata}>
        <div className={styles.attributes}>
          <span className={gradeStyles[card.grade]}>{card.grade}</span>
          <span className={styles.genre}>{card.genre}</span>
        </div>
        <span className={styles.seller} title={sellerNickname}>{sellerNickname}</span>
      </div>
      <dl className={styles.details}>
        <div><dt>가격</dt><dd>{unitPrice.toLocaleString('ko-KR')} P</dd></div>
        <div>
          <dt>잔여</dt>
          <dd>
            {remainingQuantity.toLocaleString('ko-KR')}
            <span className={styles.issuedQuantity}>{' / '}{card.issuedQuantity.toLocaleString('ko-KR')}</span>
          </dd>
        </div>
      </dl>
      <p className={styles.brand} aria-hidden="true">최애<span>의</span>포토</p>
    </Link>
  )
}
