import { inventoryResponses, inventoryScenario } from '@/features/gallery/mocks/inventory'
import SellCardPicker from './SellCardPicker'
import SellDialog from './SellDialog'

// 보유 카드 조회 결과를 판매 등록 모달의 카드 선택 화면에 전달한다.
export default function SellCardSelection() {
  const { data, error } = inventoryResponses[inventoryScenario]

  if (error) {
    return (
      <SellDialog>
        <p role="alert">{error.message}</p>
      </SellDialog>
    )
  }

  return <SellCardPicker items={data.items} />
}
