import { inventoryResponses, inventoryScenario } from '@/features/gallery/mocks/inventory'
import SellCardPicker from './SellCardPicker'

// 페이지와 모달에서 같은 보유 카드 조회 결과를 카드 선택 화면에 전달한다.
export default function SellCardSelection() {
  const { data, error } = inventoryResponses[inventoryScenario]

  if (error) {
    return <p role="alert">{error.message}</p>
  }

  return <SellCardPicker items={data.items} />
}
