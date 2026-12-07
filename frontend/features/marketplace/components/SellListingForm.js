'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { useMe } from '@/features/auth/hooks/useMe'
import { getSellListingErrors, MAX_WANTED_DESCRIPTION_LENGTH } from './sellListingValidation'
import styles from './SellListingForm.module.scss'

const grades = ['COMMON', 'RARE', 'SUPER RARE', 'LEGENDARY']
const genres = ['앨범', '특전', '팬싸', '시즌그리팅', '팬미팅', '콘서트', 'MD', '콜라보', '팬클럽', '기타']

// 선택한 카드의 판매 조건을 입력받고 오류가 있으면 같은 화면에서 수정할 수 있게 한다.
export default function SellListingForm({ item, onBack }) {
  const { card, availableQuantity } = item
  const { me } = useMe()
  const [quantity, setQuantity] = useState('1')
  const [validation, setValidation] = useState(null)
  const [imageFailed, setImageFailed] = useState(false)
  const headingRef = useRef(null)
  const id = useId()
  const errors = validation?.errors ?? {}
  const numericQuantity = Number(quantity)
  const canDecreaseQuantity = Number.isInteger(numericQuantity) && numericQuantity > 1
  const canIncreaseQuantity = Number.isInteger(numericQuantity) && numericQuantity >= 1 && numericQuantity < availableQuantity

  // 모달에서 카드 목록이 입력 폼으로 바뀌면 폼 제목에 키보드 초점을 둔다.
  useEffect(function focusListingHeading() {
    headingRef.current?.focus()
  }, [])

  // 수량 입력값을 저장해 직접 입력한 값도 증감 버튼에 반영한다.
  function handleQuantityChange(event) {
    setQuantity(event.currentTarget.value)
  }

  // 판매 수량을 한 장 줄이되 최소 한 장을 유지한다.
  function decreaseQuantity() {
    if (!canDecreaseQuantity) return

    setQuantity(String(Math.min(numericQuantity - 1, availableQuantity)))
    setValidation(null)
  }

  // 판매 가능 수량을 넘지 않는 경우에만 한 장을 늘린다.
  function increaseQuantity() {
    if (!canIncreaseQuantity) return

    setQuantity(String(numericQuantity + 1))
    setValidation(null)
  }

  // 값을 수정하면 이전 제출의 안내를 지운다.
  function clearValidation() {
    if (validation) setValidation(null)
  }

  // 카드 사진을 불러오지 못하면 대체 안내를 보여준다.
  function handleImageError() {
    setImageFailed(true)
  }

  // 폼의 현재 값을 검사하고 첫 번째 오류가 있는 입력란으로 초점을 옮긴다.
  function handleSubmit(event) {
    event.preventDefault()

    const form = event.currentTarget
    const values = Object.fromEntries(new FormData(form))
    const nextErrors = getSellListingErrors(values, item)
    const [firstError] = Object.keys(nextErrors)

    if (firstError) {
      setValidation({ errors: nextErrors })
      form.elements.namedItem(firstError)?.focus()
      return
    }

    setValidation({ isValid: true })
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} onChange={clearValidation} noValidate>
      <div className={styles.heading}>
        <p className={styles.breadcrumb} aria-hidden="true">나의 포토카드 판매하기</p>
        <h2 className={styles.cardTitle} ref={headingRef} tabIndex={-1}>{card.name}</h2>
      </div>
      <div className={styles.cardDetails}>
        <div className={styles.photo}>
          {imageFailed
            ? <span>사진을 불러오지 못했어요.</span>
            : <img src={card.imageUrl} width="360" height="270" alt={card.name} onError={handleImageError} />}
        </div>
        <div className={styles.saleFields}>
          <div className={styles.cardTags}>
            <strong className={styles.grade} data-grade={card.grade}>{card.grade}</strong>
            <span className={styles.genre}>{card.genre}</span>
            {me?.nickname && <span className={styles.seller}>{me.nickname}</span>}
          </div>
          <div className={styles.saleField}>
            <label htmlFor={`${id}-quantity`}>총 판매 수량</label>
            <div className={styles.quantityControls}>
              <div className={styles.quantity} data-invalid={Boolean(errors.quantity)}>
                <button type="button" aria-label="판매 수량 줄이기" disabled={!canDecreaseQuantity} onClick={decreaseQuantity}>−</button>
                <input
                  id={`${id}-quantity`}
                  name="quantity"
                  inputMode="numeric"
                  value={quantity}
                  onChange={handleQuantityChange}
                  aria-invalid={Boolean(errors.quantity)}
                  aria-describedby={errors.quantity ? `${id}-quantity-error` : `${id}-available`}
                />
                <button type="button" aria-label="판매 수량 늘리기" disabled={!canIncreaseQuantity} onClick={increaseQuantity}>+</button>
              </div>
              <span className={styles.available}>
                <strong aria-hidden="true">/ {availableQuantity.toLocaleString('ko-KR')}</strong>
                <span id={`${id}-available`}>최대 {availableQuantity.toLocaleString('ko-KR')}장</span>
              </span>
            </div>
            {errors.quantity && <p id={`${id}-quantity-error`} className={styles.error} role="alert">{errors.quantity}</p>}
          </div>
          <div className={styles.saleField}>
            <label htmlFor={`${id}-price`}>장당 가격</label>
            <div className={styles.price}>
              <input
                id={`${id}-price`}
                name="unitPrice"
                inputMode="numeric"
                placeholder="숫자만 입력"
                aria-invalid={Boolean(errors.unitPrice)}
                aria-describedby={errors.unitPrice ? `${id}-price-error` : undefined}
              />
              <span aria-hidden="true">P</span>
            </div>
            {errors.unitPrice && <p id={`${id}-price-error`} className={styles.error} role="alert">{errors.unitPrice}</p>}
          </div>
        </div>
      </div>
      <fieldset className={styles.exchange}>
        <legend>교환 희망 정보 <span>(선택)</span></legend>
        <div className={styles.exchangeOptions}>
          <label className={`${styles.field} ${styles.selectField}`}>
            등급
            <select name="wantedGrade" defaultValue="">
              <option value="">등급을 선택해 주세요</option>
              {/* 계약에서 허용하는 교환 희망 등급을 선택지로 보여준다. */}
              {grades.map((grade) => <option key={grade} value={grade}>{grade}</option>)}
            </select>
          </label>
          <label className={`${styles.field} ${styles.selectField}`}>
            장르
            <select name="wantedGenre" defaultValue="">
              <option value="">장르를 선택해 주세요</option>
              {/* 계약에서 허용하는 교환 희망 장르를 선택지로 보여준다. */}
              {genres.map((genre) => <option key={genre} value={genre}>{genre}</option>)}
            </select>
          </label>
        </div>
        <div className={styles.field}>
          <label htmlFor={`${id}-description`}>교환 희망 설명</label>
          <textarea
            id={`${id}-description`}
            name="wantedDescription"
            rows={4}
            maxLength={MAX_WANTED_DESCRIPTION_LENGTH}
            placeholder="설명을 입력해 주세요"
            aria-invalid={Boolean(errors.wantedDescription)}
            aria-describedby={errors.wantedDescription ? `${id}-description-error` : undefined}
          />
          {errors.wantedDescription && <p id={`${id}-description-error`} className={styles.error} role="alert">{errors.wantedDescription}</p>}
        </div>
      </fieldset>
      {validation?.isValid && <p className={styles.feedback} role="status">판매 정보를 확인했어요.</p>}
      <div className={styles.actions}>
        <button type="button" onClick={onBack}>취소하기</button>
        <button type="submit">판매하기</button>
      </div>
    </form>
  )
}
