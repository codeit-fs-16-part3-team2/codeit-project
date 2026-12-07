import SellCardSelection from '@/features/marketplace/components/SellCardSelection'
import SellDialog from '@/features/marketplace/components/SellDialog'

// 회원 화면에서 판매 링크를 누르면 카드 선택 영역을 모달에 담아 보여준다.
export default function SellModalPage() {
  return (
    <SellDialog>
      <SellCardSelection />
    </SellDialog>
  )
}
