import { notFound } from 'next/navigation'
import { getMockListingDetail } from '../../../../features/marketplace/mocks/listingDetail'
import ListingPurchaseDetail from './ListingPurchaseDetail'

// 개발 모드에서 URL의 판매 ID로 Mock 상세를 불러와 구매 화면에 전달한다.
export default async function ListingDetailPage({ params }) {
  if (process.env.NODE_ENV !== 'development') {
    return <main><h1>판매 상세</h1></main>
  }

  const { listingId } = await params
  const response = getMockListingDetail(listingId)
  if (response.error) notFound()

  return <ListingPurchaseDetail key={listingId} initialListing={response.data} />
}
