'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { useMe } from '@/features/auth/hooks/useMe'
import { isMutationOutcomeUnknown } from '@/shared/api/client'
import { queryKeys } from '@/shared/queryKeys'
import { useCreateListing } from '../hooks/useCreateListing'
import { getSellListingErrors, MAX_WANTED_DESCRIPTION_LENGTH } from './sellListingValidation'
import styles from './SellListingForm.module.scss'

const grades = ['COMMON', 'RARE', 'SUPER RARE', 'LEGENDARY']
const genres = ['앨범', '특전', '팬싸', '시즌그리팅', '팬미팅', '콘서트', 'MD', '콜라보', '팬클럽', '기타']

// 선택한 카드의 판매 조건을 입력받고 오류가 있으면 같은 화면에서 수정할 수 있게 한다.
export default function SellListingForm({
  item,
  onBack,
  initialValues,
  isSubmitting,
  onSubmittingChange,
  isCheckingInventory,
  hasInventoryError,
}) {
  const { card, availableQuantity } = item
  const { me } = useMe()
  const router = useRouter()
  const queryClient = useQueryClient()
  const submitRef = useRef(false)
  const activeFormRef = useRef(false)
  const [quantity, setQuantity] = useState(initialValues?.quantity ?? '1')
  const [validation, setValidation] = useState(null)
  const [imageFailed, setImageFailed] = useState(false)
  const headingRef = useRef(null)
  const errorRef = useRef(null)
  const id = useId()
  const errors = validation?.errors ?? {}
  const errorMessage = validation?.message
  const numericQuantity = Number(quantity)
  const canDecreaseQuantity = availableQuantity > 0 && Number.isInteger(numericQuantity) && numericQuantity > 1
  const canIncreaseQuantity = Number.isInteger(numericQuantity) && numericQuantity >= 1 && numericQuantity < availableQuantity
  const { mutateAsync } = useCreateListing()
  const isSubmitBlocked = isSubmitting || isCheckingInventory || hasInventoryError || availableQuantity === 0

  // 모달에서 카드 목록이 입력 폼으로 바뀌면 폼 제목에 키보드 초점을 둔다.
  useEffect(function focusListingHeading() {
    activeFormRef.current = true
    headingRef.current?.focus()

    // 폼이 닫힌 뒤 응답이 와도 사용자를 다른 화면으로 이동시키지 않는다.
    return function deactivateForm() {
      activeFormRef.current = false
    }
  }, [])

  // API가 돌려준 입력 오류를 바로 읽고 수정할 수 있도록 초점을 옮긴다.
  useEffect(function focusValidationMessage() {
    if (errorMessage) errorRef.current?.focus()
  }, [errorMessage])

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

  // 입력을 확인하고 서버 응답에 따라 오류를 표시하거나 등록 결과로 이동한다.
  async function handleSubmit(event) {
    event.preventDefault()
    if (!me || submitRef.current || isSubmitBlocked) return

    const form = event.currentTarget
    const values = Object.fromEntries(new FormData(form))
    const nextErrors = getSellListingErrors(values, item)
    const [firstError] = Object.keys(nextErrors)

    if (firstError) {
      setValidation({ errors: nextErrors })
      form.elements.namedItem(firstError)?.focus()
      return
    }

    const draft = { inventoryId: item.inventoryId, ...values }
    const description = values.wantedDescription.trim()
    const input = {
      inventoryId: item.inventoryId,
      quantity: Number(values.quantity),
      unitPrice: Number(values.unitPrice),
      ...(values.wantedGrade && { wantedGrade: values.wantedGrade }),
      ...(values.wantedGenre && { wantedGenre: values.wantedGenre }),
      ...(description && { wantedDescription: description }),
    }
    const meQuery = queryClient.getQueryCache().find({ queryKey: queryKeys.me, exact: true })
    submitRef.current = true
    onSubmittingChange(true)
    setValidation(null)

    // 요청을 시작한 회원의 세션이 끝났으면 늦게 도착한 결과를 버린다.
    function isCurrentSession() {
      return queryClient.getQueryCache().find({ queryKey: queryKeys.me, exact: true }) === meQuery
        && queryClient.getQueryData(queryKeys.me)?.id === me.id
    }

    let result
    try {
      const listing = await mutateAsync({ input, isCurrentSession })
      if (!isCurrentSession() || !activeFormRef.current) return

      result = {
        outcome: 'success',
        card: listing.card,
        quantity: listing.remainingQuantity,
      }
    } catch (error) {
      if (!isCurrentSession() || !activeFormRef.current) return

      const outcomeUnknown = isMutationOutcomeUnknown(error)
      if (!outcomeUnknown && error.code === 'AUTH_REQUIRED') return

      if (!outcomeUnknown && ['VALIDATION_ERROR', 'ORIGIN_NOT_ALLOWED', 'FORBIDDEN'].includes(error.code)) {
        setValidation({ message: error.message })
        return
      }

      result = {
        outcome: 'failure',
        card,
        quantity: input.quantity,
        ...(outcomeUnknown
          ? { outcomeUnknown, message: '판매 등록 결과를 확인하지 못했어요. 마켓플레이스에서 새로 등록된 판매글이 있는지 확인해 주세요.' }
          : { message: error.message, draft }),
      }
    } finally {
      if (!result) {
        submitRef.current = false
        if (activeFormRef.current) onSubmittingChange(false)
      }
    }

    queryClient.setQueryData(queryKeys.listings.registration, { ...result, memberId: me.id })
    router.replace(`/marketplace/sell/${result.outcome}`)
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
                defaultValue={initialValues?.unitPrice}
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
            <select name="wantedGrade" defaultValue={initialValues?.wantedGrade ?? ''}>
              <option value="">등급을 선택해 주세요</option>
              {/* 계약에서 허용하는 교환 희망 등급을 선택지로 보여준다. */}
              {grades.map((grade) => <option key={grade} value={grade}>{grade}</option>)}
            </select>
          </label>
          <label className={`${styles.field} ${styles.selectField}`}>
            장르
            <select name="wantedGenre" defaultValue={initialValues?.wantedGenre ?? ''}>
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
            defaultValue={initialValues?.wantedDescription}
            maxLength={MAX_WANTED_DESCRIPTION_LENGTH}
            placeholder="설명을 입력해 주세요"
            aria-invalid={Boolean(errors.wantedDescription)}
            aria-describedby={errors.wantedDescription ? `${id}-description-error` : undefined}
          />
          {errors.wantedDescription && <p id={`${id}-description-error`} className={styles.error} role="alert">{errors.wantedDescription}</p>}
        </div>
      </fieldset>
      {errorMessage && <p className={styles.error} ref={errorRef} tabIndex={-1} role="alert">{errorMessage}</p>}
      {availableQuantity === 0 && <p className={styles.error} role="status">이 카드는 현재 판매할 수 없어요. 다른 카드를 선택해 주세요.</p>}
      <div className={styles.actions}>
        <button type="button" onClick={onBack} disabled={isSubmitting}>취소하기</button>
        <button type="submit" disabled={isSubmitBlocked}>{isSubmitting ? '등록 중…' : '판매하기'}</button>
      </div>
    </form>
  )
}
