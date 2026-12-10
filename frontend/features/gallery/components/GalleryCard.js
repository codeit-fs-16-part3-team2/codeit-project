'use client'

import { useState } from 'react'
import styles from './GalleryCard.module.scss'

const gradeStyles = {
  COMMON: styles.common,
  RARE: styles.rare,
  'SUPER RARE': styles.superRare,
  LEGENDARY: styles.legendary,
}

// 카드 사진과 화면에 맞는 수량을 표시하고, 설정에 따라 최소 판매 가격을 보여준다.
export default function GalleryCard({
  item,
  imageLoading = 'lazy',
  showAvailableQuantity = false,
  showMinimumPrice = true,
  variant,
  sellerNickname,
}) {
  const [imageFailed, setImageFailed] = useState(false)
  const { card, visibleQuantity, availableQuantity } = item
  const quantity = showAvailableQuantity ? availableQuantity : visibleQuantity
  const quantityLabel = showAvailableQuantity ? '판매 가능 수량' : '보유 수량'
  const isTradeReview = variant === 'tradeReview'
  const isGallery = variant === 'gallery'
  const isInventoryPicker = variant === 'salePicker' || isTradeReview
  const cardClass = isInventoryPicker ? `${styles.card} ${styles.salePicker}` : isGallery ? `${styles.card} ${styles.gallery}` : styles.card

  // 사진을 표시하지 못하면 카드에 대체 안내를 보여준다.
  function handleImageError() {
    setImageFailed(true)
  }

  return (
    <article className={isTradeReview ? `${cardClass} ${styles.tradeReview}` : cardClass}>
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
            onError={handleImageError}
          />
        )}
      </div>
      <h2 className={styles.name} title={card.name}>{card.name}</h2>
      <div className={styles.attributes}>
        <span className={gradeStyles[card.grade]}>{card.grade}</span>
        <span className={styles.genre}>{card.genre}</span>
        {isInventoryPicker && sellerNickname && <span className={styles.seller} title={sellerNickname}>{sellerNickname}</span>}
      </div>
      <dl className={styles.details}>
        {showMinimumPrice && (
          <div><dt title={isInventoryPicker || isGallery ? '최소 판매 가격' : undefined}>{isInventoryPicker || isGallery ? '가격' : '최소 판매 가격'}</dt><dd>{card.minimumPrice.toLocaleString('ko-KR')} P</dd></div>
        )}
        <div>
          <dt title={isInventoryPicker ? '거래 가능 수량' : isGallery ? quantityLabel : undefined}>{isInventoryPicker || isGallery ? '수량' : quantityLabel}</dt>
          <dd>{quantity.toLocaleString('ko-KR')}{!isInventoryPicker && !isGallery && '장'}</dd>
        </div>
      </dl>
      <p className={styles.brand} aria-hidden="true">최애<span>의</span>포토</p>
    </article>
  )
}
