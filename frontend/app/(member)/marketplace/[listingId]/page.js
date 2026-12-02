import { notFound } from 'next/navigation'
import { getMockListingDetail } from '../../../../features/marketplace/mocks/listingDetail'
import styles from './page.module.scss'

const statusLabels = {
  ACTIVE: '판매 중',
  SOLD_OUT: '품절',
  CANCELED: '판매 취소',
}

function ListingAction({ listing }) {
  if (listing.isOwner) {
    return <p className={styles.owner}>내 판매글</p>
  }

  if (listing.status !== 'ACTIVE') {
    return <p>현재 구매할 수 없어요.</p>
  }

  return <button className={styles.purchaseButton} type="button" disabled>구매하기</button>
}

export default async function ListingDetailPage({ params }) {
  if (process.env.NODE_ENV !== 'development') {
    return <main><h1>판매 상세</h1></main>
  }

  const { listingId } = await params
  const response = getMockListingDetail(listingId)
  if (response.error) notFound()

  const listing = response.data
  const { card } = listing

  return (
    <main className={styles.page}>
      <h1>판매 상세</h1>
      <article className={styles.detail}>
        <h2>{card.name}</h2>
        <p>{card.grade} · {card.genre}</p>
        <p>{card.description}</p>
        <dl>
          <div>
            <dt>판매자</dt>
            <dd>{listing.sellerNickname}</dd>
          </div>
          <div>
            <dt>판매 상태</dt>
            <dd>{statusLabels[listing.status]}</dd>
          </div>
          <div>
            <dt>장당 가격</dt>
            <dd>{listing.unitPrice.toLocaleString('ko-KR')}P</dd>
          </div>
          <div>
            <dt>판매 잔여</dt>
            <dd>{listing.remainingQuantity}장</dd>
          </div>
        </dl>
        <ListingAction listing={listing} />
      </article>
    </main>
  )
}
