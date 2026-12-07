import ListingPurchaseDetail from './ListingPurchaseDetail'

// 주소에서 판매글 ID를 읽고, 다른 판매글로 이동하면 구매 화면의 상태를 새로 시작한다.
export default async function ListingDetailPage({ params }) {
  const { listingId } = await params

  return <ListingPurchaseDetail key={listingId} listingId={listingId} />
}
