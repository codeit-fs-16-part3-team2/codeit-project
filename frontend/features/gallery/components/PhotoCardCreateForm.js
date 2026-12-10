'use client'

import { useEffect, useId, useRef, useState } from 'react'
import Link from 'next/link'
import { useQueryClient } from '@tanstack/react-query'
import { useMe } from '@/features/auth/hooks/useMe'
import { isMutationOutcomeUnknown } from '@/shared/api/client'
import { queryKeys } from '@/shared/queryKeys'
import { createPhotoCard } from '../api/photoCards'
import { inventoryGrades, inventoryGenres } from '../constants/inventoryOptions'
import styles from './PhotoCardCreateForm.module.scss'

const maxImageSize = 5 * 1024 * 1024

function PhotoCardCreateResult({ result, onRetry }) {
  const headingRef = useRef(null)
  const succeeded = result.outcome === 'success'
  const unknown = result.outcome === 'unknown'

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
    headingRef.current?.focus({ preventScroll: true })
  }, [])

  return (
    <main className={styles.result}>
      <Link href="/my-gallery" className={styles.resultBack} aria-label="마이 갤러리로 돌아가기">
        <picture>
          <source media="(min-width: 744px)" srcSet="/marketplace/purchase-result-close.svg" width="24" height="24" />
          <img src="/marketplace/detail-back.svg" width="24" height="24" alt="" />
        </picture>
      </Link>
      <div className={styles.resultContent}>
        <h1 ref={headingRef} tabIndex={-1}>
          포토카드 생성{' '}
          {unknown ? '결과 확인 필요' : <span className={succeeded ? styles.success : styles.failure}>{succeeded ? '성공' : '실패'}</span>}
        </h1>
        {!unknown && (
          <p className={styles.resultMessage}>
            [{result.card.grade} | {result.card.name}] {succeeded
              ? `${result.quantity.toLocaleString('ko-KR')}장 생성에 성공했습니다!`
              : '포토카드 생성에 실패했습니다.'}
          </p>
        )}
        {result.message && <p className={styles.resultNote}>{result.message}</p>}
        <div className={styles.resultActions}>
          <Link href="/my-gallery" target={unknown ? '_blank' : undefined} rel={unknown ? 'noopener noreferrer' : undefined}>
            {succeeded ? '마이갤러리에서 확인하기' : unknown ? '마이갤러리에서 발행 여부 확인하기' : '마이갤러리로 돌아가기'}
          </Link>
          {!succeeded && (
            <button type="button" onClick={onRetry}>
              {unknown ? '발행되지 않았어요. 다시 시도하기' : '입력 화면으로 돌아가기'}
            </button>
          )}
        </div>
      </div>
    </main>
  )
}

export default function PhotoCardCreateForm() {
  const queryClient = useQueryClient()
  const { me } = useMe()
  const fileInputRef = useRef(null)
  const submittingRef = useRef(false)
  const fileId = useId()

  const [image, setImage] = useState(null)
  const [name, setName] = useState('')
  const [grade, setGrade] = useState('')
  const [genre, setGenre] = useState('')
  const [minimumPrice, setMinimumPrice] = useState('')
  const [issuedQuantity, setIssuedQuantity] = useState('')
  const [description, setDescription] = useState('')
  const [imageError, setImageError] = useState('')
  const [submitError, setSubmitError] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [result, setResult] = useState(null)

  const price = Number(minimumPrice)
  const quantity = Number(issuedQuantity)
  const priceInvalid = minimumPrice !== '' && (!Number.isInteger(price) || price < 0 || price > 10000)
  const quantityInvalid = issuedQuantity !== '' && (!Number.isInteger(quantity) || quantity < 1 || quantity > 10)
  const canSubmit = Boolean(me && image && name.trim() && grade && genre && minimumPrice !== '' && issuedQuantity !== ''
    && !priceInvalid && !quantityInvalid && !isLoading)

  function changeImage(event) {
    const file = event.currentTarget.files[0]
    if (!file) return

    if (file.size > maxImageSize) {
      event.currentTarget.value = ''
      setImage(null)
      setImageError('사진 파일은 5MB 이하로 선택해 주세요.')
      return
    }

    setImage(file)
    setImageError('')
  }

  function clearImage() {
    fileInputRef.current.value = ''
    fileInputRef.current.focus()
    setImage(null)
    setImageError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!canSubmit || submittingRef.current) return

    const meQuery = queryClient.getQueryCache().find({ queryKey: queryKeys.me, exact: true })
    const memberId = me.id

    function isCurrentSession() {
      return queryClient.getQueryCache().find({ queryKey: queryKeys.me, exact: true }) === meQuery
        && queryClient.getQueryData(queryKeys.me)?.id === memberId
    }

    submittingRef.current = true
    setSubmitError('')
    setIsLoading(true)

    try {
      const formData = new FormData()
      formData.append('image', image)
      formData.append('name', name.trim())
      formData.append('grade', grade)
      formData.append('genre', genre)
      formData.append('minimumPrice', String(price))
      formData.append('issuedQuantity', String(quantity))
      formData.append('description', description)

      const created = await createPhotoCard(formData, { isCurrentSession })
      if (!isCurrentSession()) return

      setResult({ outcome: 'success', card: created.card, quantity: created.inventory.visibleQuantity })
      queryClient.invalidateQueries({ queryKey: queryKeys.inventory.all })
    } catch (error) {
      if (!isCurrentSession() || error.code === 'AUTH_REQUIRED') return

      if (isMutationOutcomeUnknown(error)) {
        setResult({
          outcome: 'unknown',
          message: '발행 결과를 확인하지 못했어요. 마이 갤러리에서 카드가 만들어졌는지 확인해 주세요.',
        })
        queryClient.invalidateQueries({ queryKey: queryKeys.inventory.all })
      } else if (error.status === 400 || error.code === 'PHOTO_CARD_MONTHLY_LIMIT_REACHED') {
        setSubmitError(error.message)
      } else {
        setResult({ outcome: 'failure', card: { name: name.trim(), grade }, message: error.message })
      }
    } finally {
      submittingRef.current = false
      setIsLoading(false)
    }
  }

  if (result) return <PhotoCardCreateResult result={result} onRetry={() => setResult(null)} />

  return (
    <main className={styles.page}>
      <header className={styles.heading}>
        <Link href="/my-gallery" className={styles.backLink} aria-label="마이 갤러리로 돌아가기">
          <img src="/marketplace/detail-back.svg" width="24" height="24" alt="" />
        </Link>
        <h1>포토카드 생성</h1>
      </header>
      <form className={styles.form} onSubmit={handleSubmit} onChange={() => submitError && setSubmitError('')} noValidate>
        <label className={styles.field}>
          <span className={styles.label}>포토카드 이름</span>
          <input type="text" value={name} onChange={(event) => setName(event.target.value)} placeholder="포토카드 이름을 입력해 주세요" required />
        </label>

        <label className={styles.field}>
          <span className={styles.label}>등급</span>
          <select value={grade} onChange={(event) => setGrade(event.target.value)} required>
            <option value="" disabled>등급을 선택해 주세요</option>
            {inventoryGrades.map((value) => <option key={value}>{value}</option>)}
          </select>
        </label>

        <label className={styles.field}>
          <span className={styles.label}>장르</span>
          <select value={genre} onChange={(event) => setGenre(event.target.value)} required>
            <option value="" disabled>장르를 선택해 주세요</option>
            {inventoryGenres.map((value) => <option key={value}>{value}</option>)}
          </select>
        </label>

        <label className={styles.field}>
          <span className={styles.label}>장당 최소 가격</span>
          <input
            type="number"
            min="0"
            max="10000"
            value={minimumPrice}
            onChange={(event) => setMinimumPrice(event.target.value)}
            placeholder="가격을 입력해 주세요"
            aria-invalid={priceInvalid}
            aria-describedby={priceInvalid ? 'minimumPrice-error' : undefined}
            required
          />
          {priceInvalid && <span id="minimumPrice-error" className={styles.error}>장당 최소 가격은 0에서 10,000 사이의 정수로 입력해 주세요.</span>}
        </label>

        <label className={styles.field}>
          <span className={styles.label}>총 발행량</span>
          <input
            type="number"
            min="1"
            max="10"
            value={issuedQuantity}
            onChange={(event) => setIssuedQuantity(event.target.value)}
            placeholder="총 발행량을 입력해 주세요"
            aria-invalid={quantityInvalid}
            aria-describedby={quantityInvalid ? 'issuedQuantity-error' : undefined}
            required
          />
          {quantityInvalid && <span id="issuedQuantity-error" className={styles.error}>총 발행량은 1장에서 10장까지 입력할 수 있어요.</span>}
        </label>

        <div className={styles.field}>
          <span className={styles.label} id={fileId + '-label'}>사진 업로드</span>
          <div className={styles.upload}>
            <div className={styles.filename} data-invalid={Boolean(imageError)}>
              <span data-placeholder={!image} title={image?.name}>{image?.name ?? '사진 업로드'}</span>
              {image && <button type="button" className={styles.removeFile} aria-label="선택한 사진 제거" onClick={clearImage}>×</button>}
            </div>
            <input
              ref={fileInputRef}
              id={fileId}
              className={styles.fileInput}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              aria-labelledby={fileId + '-label'}
              aria-invalid={Boolean(imageError)}
              aria-describedby={imageError ? fileId + '-error' : fileId + '-hint'}
              onChange={changeImage}
            />
            <label className={styles.chooseFile} htmlFor={fileId}>파일 선택</label>
          </div>
          <span className={styles.fileHint} id={fileId + '-hint'}>JPEG · PNG · WebP, 5MB 이하</span>
          {imageError && <span className={styles.error} id={fileId + '-error'} role="alert">{imageError}</span>}
        </div>

        <label className={styles.field}>
          <span className={styles.label}>포토카드 설명</span>
          <textarea rows={4} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="카드 설명을 입력해 주세요" />
        </label>

        {submitError && <p className={styles.error} role="alert">{submitError}</p>}
        <button type="submit" className={styles.submit} disabled={!canSubmit}>
          {isLoading ? '생성 중…' : '생성하기'}
        </button>
      </form>
    </main>
  )
}
