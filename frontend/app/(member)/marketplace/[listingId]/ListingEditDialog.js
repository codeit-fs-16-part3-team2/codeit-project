import Image from 'next/image'
import { useRef, useState } from 'react'
import { isMutationOutcomeUnknown } from '@/shared/api/client'
import CardTags from './CardTags'
import detailStyles from './page.module.scss'
import styles from './ListingEditDialog.module.scss'

const grades = ['COMMON', 'RARE', 'SUPER RARE', 'LEGENDARY']
const genres = ['앨범', '특전', '팬싸', '시즌그리팅', '팬미팅', '콘서트', 'MD', '콜라보', '팬클럽', '기타']

// 기존 판매 정보를 입력창에 표시할 문자열로 바꾼다.
function getDraft(listing) {
  return {
    totalSaleQuantity: listing.totalSaleQuantity,
    unitPrice: String(listing.unitPrice),
    wantedGrade: listing.wantedGrade ?? '',
    wantedGenre: listing.wantedGenre ?? '',
    wantedDescription: listing.wantedDescription ?? '',
  }
}

// 폼의 값을 API 형식으로 바꾸고, 실제로 변경된 필드만 반환한다.
function getListingChanges(draft, listing, canEditQuantity) {
  const fields = {
    unitPrice: Number(draft.unitPrice),
    wantedGrade: draft.wantedGrade || null,
    wantedGenre: draft.wantedGenre || null,
    wantedDescription: draft.wantedDescription || null,
  }

  if (canEditQuantity) fields.totalSaleQuantity = draft.totalSaleQuantity

  const changes = {}
  // 지운 희망 조건은 null로 보내고, 값을 그대로 둔 항목은 요청에서 뺀다.
  for (const [name, value] of Object.entries(fields)) {
    if (listing[name] !== value) changes[name] = value
  }

  return changes
}

// 기존 희망 조건을 채우고, 빈 항목을 고르면 그 조건을 지울 수 있게 한다.
function OptionalSelect({ label, name, options, value, onChange }) {
  return (
    <label className={styles.field}>
      {label}
      <select name={name} value={value} onChange={onChange}>
        <option value="">선택 안 함</option>
        {options.map((option) => <option key={option} value={option}>{option}</option>)}
      </select>
    </label>
  )
}

// 판매 상세의 현재 값으로 수정 화면을 열고, 저장 결과에 따라 화면을 닫거나 오류를 표시한다.
export default function ListingEditDialog({ listing, onSave, canEditQuantity = false }) {
  const dialogRef = useRef(null)
  const originalListingRef = useRef(listing)
  const savingRef = useRef(false)
  const [draft, setDraft] = useState(() => getDraft(listing))
  const [error, setError] = useState(null)
  const [failedImage, setFailedImage] = useState(null)
  const [isSaving, setIsSaving] = useState(false)
  const { card, maxSaleQuantity } = listing

  // 취소했던 입력을 비우고, 상세에 저장된 값으로 수정 화면을 다시 연다.
  function openEdit() {
    const dialog = dialogRef.current
    if (!dialog || dialog.open) return

    originalListingRef.current = listing
    setDraft(getDraft(listing))
    setError(null)
    dialog.showModal()
  }

  // 모달을 닫으면 브라우저가 수정 버튼으로 키보드 초점을 되돌린다.
  function closeEdit() {
    if (savingRef.current) return

    dialogRef.current?.close()
  }

  // 저장 중에는 Esc로 모달을 닫을 수 없게 한다.
  function handleCancel(event) {
    if (savingRef.current) event.preventDefault()
  }

  // 입력의 name을 이용해 바뀐 칸 하나만 임시 저장한다.
  function handleChange(event) {
    const { name, value } = event.currentTarget
    setDraft((current) => ({ ...current, [name]: value }))
    setError(null)
  }

  // 현재 입력 수량에 한 장을 더하거나 빼고, 1장부터 판매 가능한 최대 수량까지만 허용한다.
  function changeQuantity(step) {
    setDraft((current) => {
      const quantity = current.totalSaleQuantity + step
      if (quantity < 1 || quantity > maxSaleQuantity) return current

      return { ...current, totalSaleQuantity: quantity }
    })
    setError(null)
  }

  // 총 판매 수량을 한 장 줄인다.
  function decreaseQuantity() {
    changeQuantity(-1)
  }

  // 총 판매 수량을 한 장 늘린다.
  function increaseQuantity() {
    changeQuantity(1)
  }

  // 바뀐 항목만 저장한다. 요청 중에는 중복 요청을 막고, 실패하면 입력을 유지한다.
  async function handleSubmit(event) {
    event.preventDefault()
    if (savingRef.current) return

    const changes = getListingChanges(draft, originalListingRef.current, canEditQuantity)
    if (Object.keys(changes).length === 0) {
      closeEdit()
      return
    }

    savingRef.current = true
    setIsSaving(true)
    setError(null)

    try {
      const response = await onSave(changes)
      if (response?.error) {
        setError(response.error.message)
        return
      }
    } catch (requestError) {
      setError(isMutationOutcomeUnknown(requestError)
        ? '저장 결과를 확인하지 못했어요. 다시 저장하기 전에 판매 상세에서 현재 정보를 확인해 주세요.'
        : requestError.message)
      return
    } finally {
      savingRef.current = false
      setIsSaving(false)
    }

    closeEdit()
  }

  return (
    <>
      <button type="button" aria-haspopup="dialog" onClick={openEdit}>수정하기</button>
      <dialog ref={dialogRef} className={styles.dialog} aria-labelledby="listing-edit-title" onCancel={handleCancel}>
        <header className={styles.header}>
          <h2 id="listing-edit-title">수정하기</h2>
          <button className={styles.close} type="button" aria-label="수정 화면 닫기" disabled={isSaving} onClick={closeEdit}>
            <picture>
              <source media="(min-width: 744px)" srcSet="/marketplace/purchase-close.svg" width="28" height="28" />
              <img src="/marketplace/detail-back.svg" width="24" height="24" alt="" />
            </picture>
          </button>
        </header>
        <form className={styles.form} onSubmit={handleSubmit}>
          <h3 className={styles.cardName}>{card.name}</h3>
          <div className={styles.summary}>
            <div className={styles.photo}>
              {failedImage === card.imageUrl ? (
                <span className={detailStyles.imageFallback}>사진을 불러오지 못했어요.</span>
              ) : (
                <Image src={card.imageUrl} alt={card.name} fill unoptimized sizes="(min-width: 1024px) 440px, (min-width: 744px) 50vw, 100vw" onError={() => setFailedImage(card.imageUrl)} />
              )}
            </div>
            <div className={styles.sale}>
              <div className={styles.metadata}>
                <CardTags grade={card.grade} genre={card.genre} />
                <span className={styles.seller}>{listing.sellerNickname}</span>
              </div>
              {canEditQuantity ? (
                <div className={styles.row}>
                  <span id="total-sale-quantity-label">총 판매 수량</span>
                  <div className={styles.quantity} role="group" aria-labelledby="total-sale-quantity-label" aria-describedby="total-sale-quantity-limit">
                    <div className={styles.quantityControls}>
                      <button type="button" aria-label="판매 수량 줄이기" disabled={isSaving || draft.totalSaleQuantity <= 1} onClick={decreaseQuantity}>
                        <img src="/marketplace/purchase-minus.svg" alt="" />
                      </button>
                      <output aria-label="총 판매 수량">{draft.totalSaleQuantity}</output>
                      <button type="button" aria-label="판매 수량 늘리기" disabled={isSaving || draft.totalSaleQuantity >= maxSaleQuantity} onClick={increaseQuantity}>
                        <img src="/marketplace/purchase-plus.svg" alt="" />
                      </button>
                    </div>
                    <span className={styles.quantityLimit}>
                      <span aria-hidden="true">/ {maxSaleQuantity}</span>
                      <small id="total-sale-quantity-limit">최대 {maxSaleQuantity}장</small>
                    </span>
                  </div>
                </div>
              ) : (
                <div className={styles.row}>
                  <span>판매 잔여 수량</span>
                  <strong className={styles.remaining}>{listing.remainingQuantity.toLocaleString('ko-KR')}장</strong>
                </div>
              )}
              <label className={styles.row}>
                장당 가격
                <span className={styles.price}>
                  <input
                    name="unitPrice"
                    type="number"
                    min={card.minimumPrice}
                    max={10000}
                    step={1}
                    required
                    disabled={isSaving}
                    value={draft.unitPrice}
                    onChange={handleChange}
                  />
                  <span aria-hidden="true">P</span>
                </span>
              </label>
            </div>
          </div>
          <fieldset className={styles.wishes} disabled={isSaving}>
            <legend>교환 희망 정보</legend>
            <div className={styles.wishChoices}>
              <OptionalSelect label="등급" name="wantedGrade" options={grades} value={draft.wantedGrade} onChange={handleChange} />
              <OptionalSelect label="장르" name="wantedGenre" options={genres} value={draft.wantedGenre} onChange={handleChange} />
            </div>
            <label className={styles.field}>
              교환 희망 설명
              <textarea name="wantedDescription" maxLength={200} placeholder="설명을 입력해 주세요" value={draft.wantedDescription} onChange={handleChange} />
            </label>
          </fieldset>
          {error && <p className={styles.error} role="alert">{error}</p>}
          <div className={styles.actions}>
            <button type="button" onClick={closeEdit} disabled={isSaving}>취소하기</button>
            <button type="submit" disabled={isSaving}>{isSaving ? '저장 중…' : '수정하기'}</button>
          </div>
        </form>
      </dialog>
    </>
  )
}
