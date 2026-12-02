import { notFound } from 'next/navigation'
import { getMockListingDetail } from '../../../../features/marketplace/mocks/listingDetail'
import ListingPurchaseDetail from './ListingPurchaseDetail'

export default async function ListingDetailPage({ params }) {
  if (process.env.NODE_ENV !== 'development') {
    return <main><h1>판매 상세</h1></main>
  }

  const { listingId } = await params
  const response = getMockListingDetail(listingId)
  if (response.error) notFound()

  return <ListingPurchaseDetail key={listingId} initialListing={response.data} />
}
