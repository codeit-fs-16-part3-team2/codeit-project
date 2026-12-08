import { useState } from 'react'
import { useExchangeInventory, useExchangeOffers, useSentOfferActions } from '@/features/marketplace/hooks/useExchangeOffers'
import SentOffers from './SentOffers'

// 실제 API에서 받은 제안과 보유 카드를 제안자 화면에 연결한다.
export default function ApiSentOffers({ listing, isCurrentSession, onResult }) {
  const [pickerOpen, setPickerOpen] = useState(false)
  const offers = useExchangeOffers(listing.id)
  const inventory = useExchangeInventory(pickerOpen && listing.status === 'ACTIVE')
  const { propose, cancel } = useSentOfferActions(listing.id)

  // 현재 보유 수량을 다시 읽고, 선택한 카드로 아직 교환할 수 있을 때만 제안한다.
  async function sendOffer(input) {
    if (!isCurrentSession()) return { error: { message: '로그인 정보를 확인한 뒤 다시 시도해 주세요.' } }

    try {
      const latestInventory = await inventory.refetch()
      if (!isCurrentSession()) return null
      if (latestInventory.isError) {
        return { precheckError: '교환 가능 수량을 확인하지 못했어요. 다시 시도해 주세요.' }
      }

      const card = latestInventory.data?.find((item) => item.inventoryId === input.offeredInventoryId)
      if (!card || card.availableQuantity < 1) {
        return { precheckError: '선택한 카드를 지금은 교환에 쓸 수 없어요. 다른 카드를 골라 주세요.' }
      }

      const data = await propose.mutateAsync({ input, isCurrentSession })
      if (!isCurrentSession()) return null

      return { data }
    } catch (error) {
      if (!isCurrentSession()) return null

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
