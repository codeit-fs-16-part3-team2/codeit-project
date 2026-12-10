import { useRef, useState } from 'react'
import { isMutationOutcomeUnknown } from '@/shared/api/client'
import { useExchangeInventory, useExchangeOffers, useSentOfferActions } from '@/features/marketplace/hooks/useExchangeOffers'
import SentOffers from './SentOffers'

// 실제 API에서 받은 제안과 보유 카드를 제안자 화면에 연결한다.
export default function ApiSentOffers({ listing, memberId, memberNickname, isCurrentSession, onResult }) {
  const [pickerOpen, setPickerOpen] = useState(false)
  const unconfirmedOffersRef = useRef(new Map())
  const offers = useExchangeOffers(listing.id)
  const inventory = useExchangeInventory(pickerOpen && listing.status === 'ACTIVE')
  const { propose, cancel } = useSentOfferActions(listing.id)

  function readUnconfirmedOffer(key) {
    try {
      const stored = window.sessionStorage.getItem(key)
      if (stored) return JSON.parse(stored)
    } catch {
      // 브라우저 저장소를 사용할 수 없는 동안에는 현재 화면의 기록을 사용한다.
    }
    return unconfirmedOffersRef.current.get(key)
  }

  function writeUnconfirmedOffer(key, offer) {
    if (offer) unconfirmedOffersRef.current.set(key, offer)
    else unconfirmedOffersRef.current.delete(key)

    try {
      if (offer) window.sessionStorage.setItem(key, JSON.stringify(offer))
      else window.sessionStorage.removeItem(key)
    } catch {
      // 브라우저 저장소를 사용할 수 없는 동안에는 현재 화면의 기록을 유지한다.
    }
  }

  // 보유 카드와 보낸 제안의 최신 상태를 확인한 뒤 제안을 보낸다.
  async function sendOffer(input) {
    if (!memberId || !isCurrentSession()) return { error: { message: '로그인 정보를 확인한 뒤 다시 시도해 주세요.' } }

    const { offeredInventoryId } = input
    const key = `exchange-offer:${memberId}:${listing.id}:${offeredInventoryId}`
    const [latestInventory, latestOffers] = await Promise.all([inventory.refetch(), offers.refetch()])
    if (!isCurrentSession()) return null
    if (latestOffers.isError || !latestOffers.data) {
      return { precheckError: '보낸 교환 목록을 확인하지 못했어요. 다시 시도해 주세요.' }
    }

    const items = latestOffers.data.items
    const unconfirmed = readUnconfirmedOffer(key)
    if (unconfirmed) {
      const confirmed = items.some((offer) => (
        offer.offeredCard.id === unconfirmed.cardId && !unconfirmed.previousOfferIds.includes(offer.id)
      ))
      if (!confirmed) {
        return { precheckError: '이 카드의 이전 제안 결과를 아직 확인하지 못했어요. 보낸 목록을 확인해 주세요.' }
      }

      writeUnconfirmedOffer(key, null)
      return { precheckError: '이 카드의 이전 제안이 보낸 목록에 있어요. 목록에서 상태를 확인해 주세요.' }
    }

    if (latestInventory.isError) {
      return { precheckError: '교환 가능 수량을 확인하지 못했어요. 다시 시도해 주세요.' }
    }

    const card = latestInventory.data?.find((item) => item.inventoryId === offeredInventoryId)
    if (!card || card.availableQuantity < 1) {
      return { precheckError: '선택한 카드를 지금은 교환에 쓸 수 없어요. 다른 카드를 골라 주세요.' }
    }

    const previousOfferIds = items
      .filter((offer) => offer.offeredCard.id === card.card.id)
      .map((offer) => offer.id)
    const pendingOffer = { cardId: card.card.id, previousOfferIds }
    // 요청 도중 새로고침해도 결과를 확인하기 전까지 같은 제안을 다시 보내지 않는다.
    writeUnconfirmedOffer(key, pendingOffer)

    function clearPendingOffer() {
      if (JSON.stringify(readUnconfirmedOffer(key)) === JSON.stringify(pendingOffer)) {
        writeUnconfirmedOffer(key, null)
      }
    }

    try {
      const data = await propose.mutateAsync({ input, isCurrentSession })
      clearPendingOffer()
      if (!isCurrentSession()) return null

      return { data }
    } catch (error) {
      if (!isMutationOutcomeUnknown(error)) clearPendingOffer()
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
      memberNickname={memberNickname}
      offers={offers.error?.code === 'LISTING_NOT_FOUND' ? [] : offers.data?.items ?? []}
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
