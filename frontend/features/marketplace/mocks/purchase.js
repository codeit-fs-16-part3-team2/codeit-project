export const mockBuyerStartingBalance = 10

const changesByListingId = {
  'mock-price-change': { unitPrice: 5 },
  'mock-stock-change': { remainingQuantity: 1 },
}

// 개발용 구매 API를 만든다. 이 API에서 구매할 때마다 잔액, 보유 수량, 판매 재고를 메모리에 갱신한다.
export function createMockPurchaseApi(initialListing) {
  let listing = { ...initialListing }
  let buyerPointBalance = mockBuyerStartingBalance
  let acquiredQuantity = 0
  let pendingChange = changesByListingId[initialListing.id]
  let disconnectBeforePurchase = initialListing.id === 'mock-disconnected'
  let disconnectAfterPurchase = initialListing.id === 'mock-lost-response'

  return {
    // 구매나 가격 변경이 반영된 현재 판매 정보를 복사해서 반환한다.
    async getListing() {
      return { data: { ...listing } }
    },

    // 구매로 바뀐 현재 포인트 잔액을 Mock 회원 정보에 담아 반환한다.
    async getMe() {
      return {
        data: {
          id: 'mock-buyer',
          email: 'buyer@example.com',
          nickname: '유디',
          pointBalance: buyerPointBalance,
        },
      }
    },

    // 이 Mock에서 구매한 카드와 수량을 보유 목록으로 반환한다.
    async getInventory() {
      const items = acquiredQuantity > 0 ? [{
        inventoryId: `mock-inventory-${listing.card.id}`,
        card: listing.card,
        visibleQuantity: acquiredQuantity,
        pendingExchangeQuantity: 0,
        availableQuantity: acquiredQuantity,
      }] : []
      return { data: { items, page: 1, pageSize: 20, totalItems: items.length } }
    },

    // 구매를 검증한 뒤 잔액과 수량을 갱신하고, 시나리오에 따라 요청 전 연결 끊김과 응답 유실을 재현한다.
    async purchase(order) {
      await new Promise((resolve) => setTimeout(resolve, 350))

      if (disconnectBeforePurchase) {
        disconnectBeforePurchase = false
        throw new Error('Mock: 연결이 끊겨 구매 요청이 전달되지 않았어요.')
      }

      if (pendingChange) {
        listing = { ...listing, ...pendingChange }
        pendingChange = null
      }

      const response = getPurchaseResponse(listing, order, buyerPointBalance)
      if (response.error) return response

      const { buyerPointBalance: balance, listingRemainingQuantity: remainingQuantity } = response.data
      buyerPointBalance = balance
      acquiredQuantity += response.data.quantity
      listing = {
        ...listing,
        remainingQuantity,
        status: remainingQuantity === 0 ? 'SOLD_OUT' : listing.status,
      }

      if (disconnectAfterPurchase) {
        disconnectAfterPurchase = false
        throw new Error('Mock: 구매는 처리됐지만 응답을 받지 못했어요.')
      }

      return response
    },
  }
}

// 수량, 판매 상태, 확인한 가격과 잔액을 검사하고, 통과하면 구매 이후의 잔액과 재고를 계산해 반환한다.
function getPurchaseResponse(listing, { quantity, expectedUnitPrice }, buyerPointBalance) {
  if (!Number.isInteger(quantity) || quantity < 1) {
    return { error: { code: 'VALIDATION_ERROR', message: '구매 수량을 확인해 주세요.' } }
  }

  if (listing.isOwner) {
    return { error: { code: 'FORBIDDEN', message: '내 판매글은 구매할 수 없어요.' } }
  }

  if (listing.status !== 'ACTIVE' || listing.remainingQuantity === 0) {
    return { error: { code: 'LISTING_UNAVAILABLE', message: '현재 구매할 수 없어요.' } }
  }

  if (listing.unitPrice !== expectedUnitPrice) {
    return { error: { code: 'PRICE_CHANGED', message: '장당 가격이 바뀌었어요.' } }
  }

  if (quantity > listing.remainingQuantity) {
    return { error: { code: 'INSUFFICIENT_STOCK', message: '판매 잔여 수량이 부족해요.' } }
  }

  const totalPrice = listing.unitPrice * quantity
  if (totalPrice > buyerPointBalance) {
    return { error: { code: 'INSUFFICIENT_POINTS', message: '구매에 필요한 포인트가 부족합니다.' } }
  }

  return {
    data: {
      id: crypto.randomUUID(),
      listingId: listing.id,
      quantity,
      unitPrice: listing.unitPrice,
      totalPrice,
      buyerPointBalance: buyerPointBalance - totalPrice,
      listingRemainingQuantity: listing.remainingQuantity - quantity,
      createdAt: new Date().toISOString(),
    },
  }
}
