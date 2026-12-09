import { useRef, useState } from 'react'
import { isMutationOutcomeUnknown } from '@/shared/api/client'
import { useExchangeInventory, useExchangeOffers, useSentOfferActions } from '@/features/marketplace/hooks/useExchangeOffers'
import SentOffers from './SentOffers'

// 실제 API에서 받은 제안과 보유 카드를 제안자 화면에 연결한다.
export default function ApiSentOffers({ listing, isCurrentSession, onResult }) {
  const [pickerOpen, setPickerOpen] = useState(false)
  const unconfirmedOffersRef = useRef(new Map())
  const offers = useExchangeOffers(listing.id)
  const inventory = useExchangeInventory(pickerOpen && listing.status === 'ACTIVE')
  const { propose, cancel } = useSentOfferActions(listing.id)

  // 보유 카드와 보낸 제안의 최신 상태를 확인한 뒤 제안을 보낸다.
  async function sendOffer(input) {
    if (!isCurrentSession()) return { error: { message: '로그인 정보를 확인한 뒤 다시 시도해 주세요.' } }

    const { offeredInventoryId } = input
    const [latestInventory, latestOffers] = await Promise.all([inventory.refetch(), offers.refetch()])
    if (!isCurrentSession()) return null
    if (latestOffers.isError || !latestOffers.data) {
      return { precheckError: '보낸 교환 목록을 확인하지 못했어요. 다시 시도해 주세요.' }
    }

    const items = latestOffers.data.items
    const unconfirmed = unconfirmedOffersRef.current.get(offeredInventoryId)
    if (unconfirmed) {
      const confirmed = items.some((offer) => (
        offer.offeredCard.id === unconfirmed.cardId && !unconfirmed.previousOfferIds.has(offer.id)
      ))
      if (!confirmed) {
        return { precheckError: '이 카드의 이전 제안 결과를 아직 확인하지 못했어요. 보낸 목록을 확인해 주세요.' }
      }

      unconfirmedOffersRef.current.delete(offeredInventoryId)
      return { precheckError: '이 카드의 이전 제안이 보낸 목록에 있어요. 목록에서 상태를 확인해 주세요.' }
    }

    if (latestInventory.isError) {
      return { precheckError: '교환 가능 수량을 확인하지 못했어요. 다시 시도해 주세요.' }
    }

    const card = latestInventory.data?.find((item) => item.inventoryId === offeredInventoryId)
    if (!card || card.availableQuantity < 1) {
      return { precheckError: '선택한 카드를 지금은 교환에 쓸 수 없어요. 다른 카드를 골라 주세요.' }
    }

    const previousOfferIds = new Set(items.map((offer) => offer.id))
    try {
      const data = await propose.mutateAsync({ input, isCurrentSession })
      if (!isCurrentSession()) return null

      return { data }
    } catch (error) {
      if (!isCurrentSession()) return null

      // 응답이 끊긴 요청은 보낸 목록에서 새 제안이 확인될 때까지 다시 보내지 않는다.
      if (isMutationOutcomeUnknown(error)) {
        unconfirmedOffersRef.current.set(offeredInventoryId, { cardId: card.card.id, previousOfferIds })
      }
      throw error
    }
  }

  // 제안 목록을 다시 읽고, 선택한 제안이 아직 대기 중일 때만 취소한다.
  async function cancelOffer(offerId) {
    if (!isCurrentSession()) return { error: { message: '로그인 정보를 확인한 뒤 다시 시도해 주세요.' } }

    try {
      const latestOffers = await offers.refetch()
      if (!isCurrentSession()) return null
      if (latestOffers.isError) {
        return { error: { message: '제안 상태를 확인하지 못했어요. 다시 시도해 주세요.' } }
      }

      const offer = latestOffers.data?.items.find((item) => item.id === offerId)
      if (offer?.status !== 'PENDING') {
        return { error: { message: '이미 처리됐거나 종료된 교환 제안이에요.' } }
      }

      const data = await cancel.mutateAsync({ offerId, isCurrentSession })
      if (!isCurrentSession()) return null

      return { data }
    } catch (error) {
      if (!isCurrentSession()) return null

      throw error
    }
  }

  // 보낸 목록을 불러오지 못했을 때 다시 조회한다.
  function retryOffers() {
    void offers.refetch()
  }

  // 보유 카드 조회에 실패했을 때 선택창 안에서 다시 시도한다.
  function retryInventory() {
    void inventory.refetch()
  }

  return (
    <SentOffers
      listing={listing}
      offers={offers.data?.items ?? []}
      offersLoading={offers.isPending}
      offersFetching={offers.isFetching}
      offersError={offers.isError}
      onRetryOffers={retryOffers}
      inventoryItems={inventory.data ?? []}
      inventoryLoading={inventory.isPending}
      inventoryError={inventory.isError}
      onRetryInventory={retryInventory}
      onPickerOpenChange={setPickerOpen}
      onPropose={sendOffer}
      onCancel={cancelOffer}
      onResult={onResult}
    />
  )
}
