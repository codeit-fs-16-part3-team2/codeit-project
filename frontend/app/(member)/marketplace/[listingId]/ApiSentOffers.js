import { useState } from 'react'
import { useExchangeInventory, useExchangeOffers, useSentOfferActions } from '@/features/marketplace/hooks/useExchangeOffers'
import SentOffers from './SentOffers'

// 실제 API에서 받은 제안과 보유 카드를 제안자 화면에 연결한다.
export default function ApiSentOffers({ listing, isCurrentSession, onResult }) {
  const [pickerOpen, setPickerOpen] = useState(false)
  const offers = useExchangeOffers(listing.id)
  const inventory = useExchangeInventory(pickerOpen && listing.status === 'ACTIVE')
  const { propose, cancel } = useSentOfferActions(listing.id)

  // 로그인 상태를 확인하고, 선택한 보유 카드 ID로 제안을 보낸다.
  async function sendOffer(input) {
    if (!isCurrentSession()) return { error: { message: '로그인 정보를 확인한 뒤 다시 시도해 주세요.' } }

    try {
      const data = await propose.mutateAsync({ input, isCurrentSession })
      if (!isCurrentSession()) return null

      return { data }
    } catch (error) {
      if (!isCurrentSession()) return null

      throw error
    }
  }

  // 현재 세션에서 해당 대기 제안의 취소를 요청한다.
  async function cancelOffer(offerId) {
    if (!isCurrentSession()) return { error: { message: '로그인 정보를 확인한 뒤 다시 시도해 주세요.' } }

    try {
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
