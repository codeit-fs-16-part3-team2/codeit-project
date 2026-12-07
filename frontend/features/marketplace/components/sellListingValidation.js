export const MAX_SELL_PRICE = 10_000
export const MAX_WANTED_DESCRIPTION_LENGTH = 200

// 폼에서 받은 수량과 가격이 정수인지, 카드별 한도 안에 있는지 확인한다.
export function getSellListingErrors(values, { availableQuantity, card }) {
  const errors = {}
  const quantity = Number(values.quantity)
  const unitPrice = Number(values.unitPrice)

  if (!/^\d+$/.test(values.quantity) || quantity < 1 || quantity > availableQuantity) {
    errors.quantity = `판매 수량은 1장부터 ${availableQuantity.toLocaleString('ko-KR')}장까지 입력해 주세요.`
  }

  if (!/^\d+$/.test(values.unitPrice) || unitPrice < card.minimumPrice || unitPrice > MAX_SELL_PRICE) {
    errors.unitPrice = `장당 가격은 ${card.minimumPrice.toLocaleString('ko-KR')}P부터 ${MAX_SELL_PRICE.toLocaleString('ko-KR')}P까지 정수로 입력해 주세요.`
  }

  if (values.wantedDescription.length > MAX_WANTED_DESCRIPTION_LENGTH) {
    errors.wantedDescription = `교환 희망 설명은 ${MAX_WANTED_DESCRIPTION_LENGTH}자까지 입력해 주세요.`
  }

  return errors
}
