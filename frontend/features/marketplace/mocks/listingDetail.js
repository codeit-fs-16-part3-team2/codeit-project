const card = {
  id: 'mock-card-star',
  name: '별빛 포토카드',
  minimumPrice: 4,
  grade: 'COMMON',
  genre: '앨범',
  description: '밤하늘을 배경으로 찍은 포토카드예요.',
  imageUrl: 'https://picsum.photos/360/270?random=10',
  issuedQuantity: 10,
}

const buyerListing = {
  id: 'mock-buyer',
  card,
  sellerNickname: '별빛',
  unitPrice: 4,
  remainingQuantity: 3,
  status: 'ACTIVE',
  createdAt: '2026-12-02T00:00:00Z',
  wantedGrade: null,
  wantedGenre: null,
  wantedDescription: null,
  isOwner: false,
  canceledAt: null,
}

const listings = [
  buyerListing,
  { ...buyerListing, id: 'mock-owner', sellerNickname: '유디', isOwner: true },
]

export function getMockListingDetail(listingId) {
  const listing = listings.find((item) => item.id === listingId)

  if (!listing) {
    return { error: { code: 'LISTING_NOT_FOUND', message: '판매글을 찾을 수 없어요.' } }
  }

  return { data: listing }
}
