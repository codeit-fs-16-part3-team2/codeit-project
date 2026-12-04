import { listingResponses } from './listings'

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

// 구매 시나리오와 마켓플레이스 목록에서 판매 ID를 조회한다.
export function getMockListingDetail(listingId) {
  const scenarioListing = listings.find((item) => item.id === listingId)
  if (scenarioListing) return { data: scenarioListing }

  const listing = listingResponses.success.data.items.find((item) => item.id === listingId)

  if (!listing) {
    return { error: { code: 'LISTING_NOT_FOUND', message: '판매글을 찾을 수 없어요.' } }
  }

  return {
    data: {
      ...listing,
      wantedGrade: null,
      wantedGenre: null,
      wantedDescription: null,
      isOwner: false,
      canceledAt: null,
    },
  }
}
