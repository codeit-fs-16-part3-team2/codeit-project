const card = {
  id: 'mock-card-yard',
  name: '우리집 앞마당',
  minimumPrice: 0,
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
  { ...buyerListing, id: 'mock-exchange-failure' },
  {
    ...buyerListing,
    id: 'mock-canceled-visitor',
    status: 'CANCELED',
    canceledAt: '2026-12-03T00:00:00Z',
  },
  {
    ...buyerListing,
    id: 'mock-owner',
    sellerNickname: '유디',
    totalSaleQuantity: 2,
    maxSaleQuantity: 3,
    remainingQuantity: 2,
    isOwner: true,
  },
]

// 시연용 ID만 찾아 반환한다. 다른 회원의 취소 판매글에는 상세를 제공하지 않는다.
export function getMockListingDetail(listingId) {
  const listing = listings.find((item) => item.id === listingId)
  if (!listing) return null

  if (listing.status === 'CANCELED' && !listing.isOwner) {
    return { error: { code: 'LISTING_NOT_FOUND', message: '판매글을 찾을 수 없어요.' } }
  }

  return { data: listing }
}

// 수정 요청의 권한과 값의 범위를 확인하고 수정된 판매 상세를 반환한다.
export function updateMockListing(listing, changes) {
  if (!listing.isOwner) {
    return { error: { code: 'FORBIDDEN', message: '판매자만 수정할 수 있어요.' } }
  }

  if (listing.status !== 'ACTIVE') {
    return { error: { code: 'LISTING_UNAVAILABLE', message: '현재 판매를 수정할 수 없어요.' } }
  }

  const editableFields = ['totalSaleQuantity', 'unitPrice', 'wantedGrade', 'wantedGenre', 'wantedDescription']
  const fields = Object.keys(changes)
  if (fields.length === 0 || fields.some((name) => !editableFields.includes(name))) {
    return { error: { code: 'VALIDATION_ERROR', message: '수정할 판매 정보를 확인해 주세요.' } }
  }

  const { unitPrice } = changes
  if (unitPrice !== undefined &&
      (!Number.isInteger(unitPrice) || unitPrice < listing.card.minimumPrice || unitPrice > 10000)) {
    return { error: { code: 'VALIDATION_ERROR', message: '장당 가격을 확인해 주세요.' } }
  }

  const { totalSaleQuantity } = changes
  if (totalSaleQuantity === undefined) return { data: { ...listing, ...changes } }

  // 구매·교환으로 이미 나간 수량을 유지하고, 수정한 차이만 잔여 수량에 반영한다.
  const remainingQuantity = listing.remainingQuantity + totalSaleQuantity - listing.totalSaleQuantity
  if (!Number.isInteger(totalSaleQuantity) ||
      totalSaleQuantity < 1 || totalSaleQuantity > listing.maxSaleQuantity || remainingQuantity < 0) {
    return { error: { code: 'VALIDATION_ERROR', message: '총 판매 수량을 확인해 주세요.' } }
  }

  const status = remainingQuantity === 0 ? 'SOLD_OUT' : listing.status
  return { data: { ...listing, ...changes, remainingQuantity, status } }
}

// 판매 중인 자기 판매글에 취소 상태와 시각을 기록하고, 취소 당시 잔여 수량을 보존한다.
export function cancelMockListing(listing) {
  if (!listing.isOwner) {
    return { error: { code: 'FORBIDDEN', message: '판매자만 판매를 취소할 수 있어요.' } }
  }

  if (listing.status !== 'ACTIVE') {
    return { error: { code: 'LISTING_UNAVAILABLE', message: '이미 종료된 판매예요.' } }
  }

  return { data: { ...listing, status: 'CANCELED', canceledAt: new Date().toISOString() } }
}
