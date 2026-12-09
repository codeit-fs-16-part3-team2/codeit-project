const sampleOffers = [
  {
    id: 'mock-offer-spain',
    proposerNickname: '별이',
    offeredCard: {
      id: 'mock-card-spain',
      name: '스페인 여행',
      grade: 'COMMON',
      genre: '기타',
      minimumPrice: 0,
      issuedQuantity: 4,
      description: '여행에서 만난 풍경을 담은 포토카드예요.',
      imageUrl: 'https://picsum.photos/360/270?random=10',
    },
    createdAt: '2026-12-03T00:00:00Z',
  },
  {
    id: 'mock-offer-sunset',
    proposerNickname: '하늘',
    offeredCard: {
      id: 'mock-card-sunset',
      name: "How Far I'll Go",
      grade: 'SUPER RARE',
      genre: '기타',
      minimumPrice: 0,
      issuedQuantity: 5,
      description: '해 질 무렵의 풍경을 담은 포토카드예요.',
      imageUrl: 'https://picsum.photos/360/270?random=11',
    },
    createdAt: '2026-12-02T23:00:00Z',
  },
]

// 개발용 판매자가 받은 제안을 조회 응답과 같은 형태로 돌려준다.
export function getMockReceivedOffers(listing) {
  if (!listing.isOwner || listing.id !== 'mock-owner') return { data: { items: [] } }

  const items = sampleOffers.map((offer) => ({
    ...offer,
    listingId: listing.id,
    status: 'PENDING',
    resolvedAt: null,
  }))
  return { data: { items: closeMockPendingOffers(items, listing) } }
}

// 판매가 끝났을 때 아직 결정되지 않은 제안에만 종료 상태와 시각을 기록한다.
export function closeMockPendingOffers(items, { status, canceledAt }, resolvedAt = new Date().toISOString()) {
  if (status === 'ACTIVE') return items

  const closedStatus = status === 'CANCELED' ? 'CLOSED_LISTING_CANCELED' : 'CLOSED_SOLD_OUT'
  return items.map((offer) => {
    if (offer.status !== 'PENDING') return offer

    return { ...offer, status: closedStatus, resolvedAt: canceledAt ?? resolvedAt }
  })
}

// 대기 중인 제안을 승인·거절하고, 승인 시 판매 잔여 수량과 다른 제안의 상태도 갱신한다.
export function resolveMockReceivedOffer(listing, items, offerId, action) {
  if (!listing.isOwner) {
    return { error: { code: 'FORBIDDEN', message: '판매자만 교환 제안을 처리할 수 있어요.' } }
  }

  if (action !== 'approve' && action !== 'reject') {
    return { error: { code: 'VALIDATION_ERROR', message: '교환 제안을 어떻게 처리할지 확인해 주세요.' } }
  }

  const offer = items.find((item) => item.id === offerId && item.listingId === listing.id)
  if (!offer) {
    return { error: { code: 'EXCHANGE_OFFER_NOT_FOUND', message: '교환 제안을 찾을 수 없어요.' } }
  }

  if (offer.status !== 'PENDING' || listing.status !== 'ACTIVE' || listing.remainingQuantity < 1) {
    return { error: { code: 'EXCHANGE_ALREADY_RESOLVED', message: '이미 종료된 교환 제안이에요.' } }
  }

  const resolvedAt = new Date().toISOString()
  const resolvedOffer = { ...offer, status: action === 'approve' ? 'APPROVED' : 'REJECTED', resolvedAt }
  const updatedOffers = items.map((item) => item.id === offerId ? resolvedOffer : item)
  if (action === 'reject') return { data: { listing, items: updatedOffers } }

  const remainingQuantity = listing.remainingQuantity - 1
  const updatedListing = { ...listing, remainingQuantity, status: remainingQuantity === 0 ? 'SOLD_OUT' : listing.status }
  return {
    data: {
      listing: updatedListing,
      items: closeMockPendingOffers(updatedOffers, updatedListing, resolvedAt),
    },
  }
}
