const card = {
  id: 'mock-card-yard',
  name: '우리집 앞마당',
  minimumPrice: 4,
  grade: 'LEGENDARY',
  genre: '앨범',
  description: '우리집 앞마당 포토카드입니다. 우리집 앞마당 포토카드입니다. 우리집 앞마당 포토카드입니다.',
  imageUrl: '/marketplace/yard.png',
  issuedQuantity: 5,
}

const buyerListing = {
  id: 'mock-buyer',
  card,
  sellerNickname: '미쓰손',
  unitPrice: 4,
  remainingQuantity: 3,
  status: 'ACTIVE',
  createdAt: '2026-12-02T00:00:00Z',
  wantedGrade: 'RARE',
  wantedGenre: '앨범',
  wantedDescription: '푸릇푸릇한 여름 풍경, 눈 많이 내린 겨울 풍경 사진에 관심이 많습니다.',
  isOwner: false,
  canceledAt: null,
}

const listings = [
  buyerListing,
  {
    ...buyerListing,
    id: 'mock-free-purchase',
    card: { ...card, id: 'mock-card-yard-free', minimumPrice: 0 },
    unitPrice: 0,
    remainingQuantity: 1,
  },
  { ...buyerListing, id: 'mock-price-change' },
  { ...buyerListing, id: 'mock-stock-change' },
  { ...buyerListing, id: 'mock-lost-response' },
  { ...buyerListing, id: 'mock-disconnected' },
  { ...buyerListing, id: 'mock-owner', sellerNickname: '유디', isOwner: true },
]

// 판매 ID에 맞는 개발용 매물을 반환하고, 없으면 상세 조회 오류를 돌려준다.
export function getMockListingDetail(listingId) {
  const listing = listings.find((item) => item.id === listingId)

  if (!listing) {
    return { error: { code: 'LISTING_NOT_FOUND', message: '판매글을 찾을 수 없어요.' } }
  }

  return { data: listing }
}
