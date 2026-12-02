export const mockBuyerStartingBalance = 10

export async function submitMockPurchase(listing, { quantity, expectedUnitPrice }, buyerPointBalance) {
  await new Promise((resolve) => setTimeout(resolve, 350))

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
