import { notFound } from 'next/navigation'
import { getMockListingDetail } from '../../../../features/marketplace/mocks/listingDetail'
import ListingPurchaseDetail from './ListingPurchaseDetail'

export default async function ListingDetailPage({ params }) {
  const { listingId } = await params
  const response = getMockListingDetail(listingId)
  if (response.error) notFound()

  return <ListingPurchaseDetail key={listingId} initialListing={response.data} />
}
