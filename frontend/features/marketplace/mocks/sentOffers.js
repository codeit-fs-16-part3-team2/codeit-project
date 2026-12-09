const eligibleInventory = [
  {
    inventoryId: 'mock-inventory-winter',
    card: {
      id: 'mock-card-winter',
      name: '겨울 산책',
      grade: 'RARE',
      genre: '콘서트',
      description: '눈 내린 산책길을 담은 포토카드예요.',
      imageUrl: 'https://picsum.photos/360/270?random=10',
      issuedQuantity: 3,
      minimumPrice: 0,
    },
    visibleQuantity: 1,
  },
  {
    inventoryId: 'mock-inventory-sunset',
    card: {
      id: 'mock-card-evening',
      name: '노을빛 바다',
      grade: 'COMMON',
      genre: '특전',
      description: '해 질 무렵의 바다를 담은 포토카드예요.',
      imageUrl: 'https://picsum.photos/360/270?random=11',
      issuedQuantity: 5,
      minimumPrice: 0,
    },
    visibleQuantity: 1,
  },
]

// 보유 카드 가운데 대기 중인 제안 수량을 빼서 새 거래에 쓸 수 있는 수량을 계산한다.
export function getMockOfferInventory(listing, offers) {
  const inventory = [
    ...eligibleInventory,
    { inventoryId: 'mock-inventory-same-card', card: listing.card, visibleQuantity: 1 },
  ]
  const items = inventory.map((item) => {
    const pendingExchangeQuantity = offers.filter((offer) =>
      offer.status === 'PENDING' && offer.offeredCard.id === item.card.id,
    ).length
    return { ...item, pendingExchangeQuantity, availableQuantity: item.visibleQuantity - pendingExchangeQuantity }
  })

  return { data: { items, page: 1, pageSize: 20, totalItems: items.length } }
}

// 제안 가능 여부를 확인하고, 선택한 보유 카드 한 장으로 대기 중인 제안을 만든다.
export function createMockSentOffer(listing, offers, { offeredInventoryId }) {
  if (listing.isOwner) {
    return { error: { code: 'FORBIDDEN', message: '내 판매글에는 교환을 제안할 수 없어요.' } }
  }

  if (listing.status !== 'ACTIVE' || listing.remainingQuantity < 1) {
    return { error: { code: 'LISTING_UNAVAILABLE', message: '현재 교환을 제안할 수 없어요.' } }
  }

  const { data } = getMockOfferInventory(listing, offers)
  const selected = data.items.find(({ inventoryId }) => inventoryId === offeredInventoryId)
  if (!selected) {
    return { error: { code: 'INVENTORY_NOT_FOUND', message: '선택한 보유 카드를 찾을 수 없어요.' } }
  }

  if (selected.card.id === listing.card.id) {
    return { error: { code: 'SAME_CARD_EXCHANGE_NOT_ALLOWED', message: '판매 카드와 다른 종류를 선택해 주세요.' } }
  }

  if (selected.availableQuantity < 1) {
    return { error: { code: 'INSUFFICIENT_AVAILABLE_QUANTITY', message: '교환에 사용할 수 있는 수량이 부족해요.' } }
  }

  // 별도 확인 주소에서 서버 오류가 났을 때의 결과 화면을 재현한다.
  if (listing.id === 'mock-exchange-failure') {
    return { error: { code: 'INTERNAL_ERROR', message: '교환 제안을 처리하지 못했어요.' } }
  }

  return {
    data: {
      id: crypto.randomUUID(),
      listingId: listing.id,
      proposerNickname: '유디',
      offeredCard: selected.card,
      status: 'PENDING',
      createdAt: new Date().toISOString(),
      resolvedAt: null,
    },
  }
}

// 이 판매 상세에서 내가 보낸 대기 제안만 취소 처리한다.
export function cancelMockSentOffer(listing, offers, offerId) {
  if (listing.isOwner) {
    return { error: { code: 'FORBIDDEN', message: '제안을 보낸 회원만 취소할 수 있어요.' } }
  }

  const offer = offers.find((item) => item.id === offerId && item.listingId === listing.id)
  if (!offer) {
    return { error: { code: 'EXCHANGE_OFFER_NOT_FOUND', message: '교환 제안을 찾을 수 없어요.' } }
  }

  if (offer.status !== 'PENDING' || listing.status !== 'ACTIVE') {
    return { error: { code: 'EXCHANGE_ALREADY_RESOLVED', message: '이미 종료된 교환 제안이에요.' } }
  }

  return { data: { ...offer, status: 'CANCELED_BY_PROPOSER', resolvedAt: new Date().toISOString() } }
}
