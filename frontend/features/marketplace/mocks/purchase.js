export const mockBuyerStartingBalance = 10

const changesByListingId = {
  'mock-price-change': { unitPrice: 5 },
  'mock-stock-change': { remainingQuantity: 1 },
}

export function createMockPurchaseApi(initialListing) {
  let listing = { ...initialListing }
  let buyerPointBalance = mockBuyerStartingBalance
  let acquiredQuantity = 0
  let pendingChange = changesByListingId[initialListing.id]
  let disconnectBeforePurchase = initialListing.id === 'mock-disconnected'
  let disconnectAfterPurchase = initialListing.id === 'mock-lost-response'

  return {
    async getListing() {
      return { data: { ...listing } }
    },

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
