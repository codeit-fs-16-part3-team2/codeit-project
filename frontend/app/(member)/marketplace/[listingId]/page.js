import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getMockListingDetail } from '../../../../features/marketplace/mocks/listingDetail'
import PurchaseQuantity from './PurchaseQuantity'
import styles from './page.module.scss'

function CardTags({ grade, genre }) {
  return (
    <div className={styles.tags}>
      {grade && <span className={styles.grade} data-grade={grade}>{grade}</span>}
      {grade && genre && <span className={styles.tagDivider} aria-hidden="true">|</span>}
      {genre && <span>{genre}</span>}
    </div>
  )
}

function ListingAction({ listing }) {
  if (listing.isOwner) {
    return <p className={styles.owner}>내 판매글</p>
  }

  if (listing.status !== 'ACTIVE' || listing.remainingQuantity < 1) {
    return <p>현재 구매할 수 없어요.</p>
  }

  return (
    <PurchaseQuantity
      key={listing.id}
      cardName={listing.card.name}
      cardGrade={listing.card.grade}
      unitPrice={listing.unitPrice}
      remainingQuantity={listing.remainingQuantity}
    />
  )
}

function ExchangeInfo({ listing }) {
  const { wantedDescription, wantedGrade, wantedGenre } = listing
  if (!wantedDescription && !wantedGrade && !wantedGenre) return null

  return (
    <section className={styles.exchange} aria-labelledby="exchange-title">
      <h2 id="exchange-title">교환 희망 정보</h2>
      <div className={styles.exchangeDetails}>
        {wantedDescription && <p>{wantedDescription}</p>}
        <CardTags grade={wantedGrade} genre={wantedGenre} />
      </div>
      {!listing.isOwner && (
        <button type="button" className={styles.exchangeButton} disabled>포토카드 교환하기</button>
      )}
    </section>
  )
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
      <nav className={styles.mobileNav} aria-label="판매 상세 탐색">
        <Link href="/marketplace" aria-label="마켓플레이스로 돌아가기">
          <img src="/marketplace/detail-back.svg" alt="" />
        </Link>
        <span>마켓플레이스</span>
      </nav>
      <Link className={styles.breadcrumb} href="/marketplace">마켓플레이스</Link>
      <h1 className={styles.title}>{card.name}</h1>
      <article className={styles.layout}>
        <div className={styles.photo}>
          <Image
            src={card.imageUrl}
            alt={card.name}
            fill
            loading="eager"
            sizes="(min-width: 1520px) 960px, (min-width: 1024px) 65vw, (min-width: 744px) 50vw, 100vw"
          />
        </div>
        <div className={styles.detail}>
          <div className={styles.metadata}>
            <CardTags grade={card.grade} genre={card.genre} />
            <span className={styles.seller}>{listing.sellerNickname}</span>
          </div>
          <p className={styles.description}>{card.description}</p>
          <dl className={styles.metrics}>
            <div>
              <dt>가격</dt>
              <dd><strong>{listing.unitPrice.toLocaleString('ko-KR')} P</strong></dd>
            </div>
            <div>
              <dt>잔여</dt>
              <dd>
                <strong aria-label={`판매 잔여 ${listing.remainingQuantity}장`}>{listing.remainingQuantity}</strong>
                {' / '}
                <span aria-label={`전체 발행 ${card.issuedQuantity}장`}>{card.issuedQuantity}</span>
              </dd>
            </div>
          </dl>
          <ListingAction listing={listing} />
        </div>
      </article>
      <ExchangeInfo listing={listing} />
    </main>
  )
}
