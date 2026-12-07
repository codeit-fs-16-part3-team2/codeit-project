'use client'

import { useSellInventory } from '../hooks/useSellInventory'
import SellCardPicker from './SellCardPicker'
import SellDialog from './SellDialog'
import styles from './SellCardPicker.module.scss'

// 보유 카드를 불러오지 못하면 모달 안에서 다시 조회할 수 있게 한다.
function SellInventoryError({ onReload, isFetching }) {
  return (
    <div className={styles.inventoryNotice}>
      <p role="alert">보유 카드를 불러오지 못했어요.</p>
      <button type="button" onClick={onReload} disabled={isFetching}>다시 불러오기</button>
    </div>
  )
}

// 보유 카드 조회 결과를 판매 등록 모달의 카드 선택 화면에 전달한다.
export default function SellCardSelection() {
  const { data, isPending, isError, isFetching, refetch } = useSellInventory()

  if (isPending) {
    return (
      <SellDialog>
        <p role="status">보유 카드를 불러오고 있어요.</p>
      </SellDialog>
    )
  }

  // 조회를 다시 시작해도 카드 선택 상태와 입력 폼은 유지한다.
  function reloadInventory() {
    void refetch()
  }

  const notice = isError ? <SellInventoryError onReload={reloadInventory} isFetching={isFetching} /> : null

  if (!data) {
    return <SellDialog>{notice}</SellDialog>
  }

  return <SellCardPicker items={data} inventoryNotice={notice} isInventoryUpdating={isFetching} />
}
