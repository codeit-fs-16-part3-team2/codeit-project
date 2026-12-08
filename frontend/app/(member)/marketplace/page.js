import { Suspense } from 'react'
import MarketplaceView from '../../../features/marketplace/components/MarketplaceView'

export default function MarketplacePage() {
  return (
    <Suspense fallback={<p>마켓플레이스를 불러오고 있어요.</p>}>
      <MarketplaceView />
    </Suspense>
  )
}
