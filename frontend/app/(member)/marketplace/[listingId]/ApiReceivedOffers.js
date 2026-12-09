import { useExchangeOffers, useReceivedOfferAction } from '@/features/marketplace/hooks/useExchangeOffers'
import ReceivedOffers from './ReceivedOffers'

// 실제 판매 상세의 판매자에게 받은 제안과 처리 결과를 보여준다.
export default function ApiReceivedOffers({ listing, isCurrentSession }) {
  const offers = useExchangeOffers(listing.id)
  const resolve = useReceivedOfferAction(listing.id)

  // 현재 세션에서만 승인·거절 결과를 확인창에 전달한다.
  async function resolveOffer(offerId, action) {
    if (!isCurrentSession()) return { error: { message: '로그인 정보를 확인한 뒤 다시 시도해 주세요.' } }

    try {
      const data = await resolve.mutateAsync({ offerId, action, isCurrentSession })
      if (!isCurrentSession()) return null

      return { data }
    } catch (error) {
      if (!isCurrentSession()) return null

      throw error
    }
  }

  // 받은 목록 조회에 실패했을 때 다시 시도한다.
  function retryOffers() {
    void offers.refetch()
  }

  return (
    <ReceivedOffers
      offers={offers.error?.code === 'LISTING_NOT_FOUND' ? [] : offers.data?.items ?? []}
      isLoading={offers.isPending}
      hasLoadError={offers.isError}
      onRetry={retryOffers}
      canResolve={listing.status === 'ACTIVE' && !offers.isFetching && !offers.isError}
      onResolve={resolveOffer}
    />
  )
}
