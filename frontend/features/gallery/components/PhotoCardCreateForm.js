'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useQueryClient } from '@tanstack/react-query'
import { useMe } from '@/features/auth/hooks/useMe'
import { isMutationOutcomeUnknown } from '@/shared/api/client'
import { queryKeys } from '@/shared/queryKeys'
import { createPhotoCard } from '../api/photoCards'
import styles from './PhotoCardCreateForm.module.scss'

const grades = ['COMMON', 'RARE', 'SUPER RARE', 'LEGENDARY']
const genres = ['앨범', '특전', '팬싸', '시즌그리팅', '팬미팅', '콘서트', 'MD', '콜라보', '팬클럽', '기타']

export default function PhotoCardCreateForm() {
  const queryClient = useQueryClient()
  const { me } = useMe()

  const [image, setImage] = useState(null)
  const [name, setName] = useState('')
  const [grade, setGrade] = useState('COMMON')
  const [genre, setGenre] = useState('앨범')
  const [minimumPrice, setMinimumPrice] = useState('')
  const [issuedQuantity, setIssuedQuantity] = useState('')
  const [description, setDescription] = useState('')

  const [errorMessage, setErrorMessage] = useState('')
  const [errorField, setErrorField] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isResultUnknown, setIsResultUnknown] = useState(false)
  const [result, setResult] = useState(null)

  function showError(field, message) {
    setErrorField(field)
    setErrorMessage(message)
  }

  async function handleSubmit(event) {
    event.preventDefault()

    // 사진을 고르지 않았으면 서버에 보내지 않는다.
    if (!image) {
      showError('image', '사진을 선택해 주세요.')
      return
    }

    // 이름이 비었거나 공백뿐이면 보내지 않는다.
    if (name.trim() === '') {
      showError('name', '카드 이름을 입력해 주세요.')
      return
    }

    // 가격은 0부터 10000까지의 정수만 보낼 수 있다.
    const price = Number(minimumPrice)
    if (minimumPrice === '' || !Number.isInteger(price) || price < 0 || price > 10000) {
      showError('minimumPrice', '장당 최소 가격은 0에서 10000 사이의 정수로 입력해 주세요.')
      return
    }

    // 발행량은 1장부터 10장까지의 정수만 보낼 수 있다.
    const quantity = Number(issuedQuantity)
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
      showError('issuedQuantity', '총 발행량은 1에서 10 사이의 정수로 입력해 주세요.')
      return
    }

    // 회원 정보를 아직 못 불러왔으면 보내지 않는다.
    if (!me) {
      showError('', '회원 정보를 불러오는 중입니다. 잠시 후 다시 시도해 주세요.')
      return
    }

    // 요청을 보내는 시점의 로그인 세션을 기억해 둔다.
    const meQuery = queryClient.getQueryCache().find({ queryKey: queryKeys.me, exact: true })
    const memberId = me.id

    // 응답이 왔을 때 아직 같은 세션인지 확인한다.
    function isCurrentSession() {
      return queryClient.getQueryCache().find({ queryKey: queryKeys.me, exact: true }) === meQuery
        && queryClient.getQueryData(queryKeys.me)?.id === memberId
    }

    setErrorMessage('')
    setErrorField('')
    setIsLoading(true)

    try {
      // 사진과 글자를 함께 담는 상자를 만듭니다.
      const formData = new FormData()
      formData.append('image', image)
      formData.append('name', name.trim())
      formData.append('grade', grade)
      formData.append('genre', genre)
      formData.append('minimumPrice', String(price))
      formData.append('issuedQuantity', String(quantity))
      formData.append('description', description)

      // 201 응답에는 발행된 카드와 갤러리 항목이 들어 있다.
      const created = await createPhotoCard(formData, { isCurrentSession })

      // 그 사이 세션이 바뀌었으면 아무것도 하지 않는다.
      if (!isCurrentSession()) return

      // 받은 결과를 바로 보여주고, 갤러리는 백그라운드에서 갱신한다.
      setResult(created)
      queryClient.invalidateQueries({ queryKey: queryKeys.inventory.all })
    } catch (error) {
      if (!isCurrentSession()) return

      // 서버가 저장했는데 응답만 유실됐을 수 있다.
      // 다시 보내면 카드가 두 장 생기고 월 발행 한도도 한 번 더 깎인다.
      if (isMutationOutcomeUnknown(error)) {
        setErrorMessage('발행 결과를 확인하지 못했어요. 마이 갤러리에서 카드가 만들어졌는지 확인한 뒤 다시 시도해 주세요.')
        setIsResultUnknown(true)
        queryClient.invalidateQueries({ queryKey: queryKeys.inventory.all })
        return
      }

      setErrorMessage(error.message)
    } finally {
      setIsLoading(false)
    }
  }
  function handleRetry() {
    setIsResultUnknown(false)
    setErrorMessage('')
  }

  // 발행에 성공하면 서버가 돌려준 카드와 수량을 바로 보여준다.
  if (result) {
    return (
      <div className={styles.success}>
        <h2 className={styles.successTitle}>포토카드를 발행했어요</h2>
        <img className={styles.successImage} src={result.card.imageUrl} alt={result.card.name} />
        <p className={styles.successName}>{result.card.name}</p>
        <p className={styles.successMeta}>{result.card.grade} · {result.card.genre}</p>
        <p className={styles.successCount}>
          마이 갤러리에 {result.inventory.visibleQuantity}장이 추가되었습니다.
        </p>
        <Link href="/my-gallery" className={styles.successLink}>마이 갤러리로 가기</Link>
      </div>
    )
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <label className={styles.field}>
        <span className={styles.label}>사진</span>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(event) => setImage(event.target.files[0] ?? null)}
          aria-invalid={errorField === 'image'}
          aria-describedby={errorField === 'image' ? 'image-error' : undefined}
        />
        <span className={styles.hint}>JPEG · PNG · WebP, 5MB 이하</span>
      </label>
      {errorField === 'image' && (
        <p id="image-error" className={styles.error}>{errorMessage}</p>
      )}

      <label className={styles.field}>
        <span className={styles.label}>카드 이름</span>
        <input
          type="text"
          value={name}
          onChange={(event) => setName(event.target.value)}
          aria-invalid={errorField === 'name'}
          aria-describedby={errorField === 'name' ? 'name-error' : undefined}
        />
      </label>
      {errorField === 'name' && (
        <p id="name-error" className={styles.error}>{errorMessage}</p>
      )}

      <label className={styles.field}>
        <span className={styles.label}>등급</span>
        <select value={grade} onChange={(event) => setGrade(event.target.value)}>
          {grades.map((item) => (
            <option key={item} value={item}>{item}</option>
          ))}
        </select>
      </label>

      <label className={styles.field}>
        <span className={styles.label}>장르</span>
        <select value={genre} onChange={(event) => setGenre(event.target.value)}>
          {genres.map((item) => (
            <option key={item} value={item}>{item}</option>
          ))}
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
          aria-invalid={errorField === 'minimumPrice'}
          aria-describedby={errorField === 'minimumPrice' ? 'minimumPrice-error' : undefined}
        />
      </label>
      {errorField === 'minimumPrice' && (
        <p id="minimumPrice-error" className={styles.error}>{errorMessage}</p>
      )}

      <label className={styles.field}>
        <span className={styles.label}>총 발행량</span>
        <input
          type="number"
          min="1"
          max="10"
          value={issuedQuantity}
          onChange={(event) => setIssuedQuantity(event.target.value)}
          aria-invalid={errorField === 'issuedQuantity'}
          aria-describedby={errorField === 'issuedQuantity' ? 'issuedQuantity-error' : undefined}
        />
      </label>
      {errorField === 'issuedQuantity' && (
        <p id="issuedQuantity-error" className={styles.error}>{errorMessage}</p>
      )}

      <label className={styles.field}>
        <span className={styles.label}>카드 설명</span>
        <textarea
          rows={4}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />
      </label>

      {errorMessage && errorField === '' && <p className={styles.error}>{errorMessage}</p>}
      {isResultUnknown && (
        <div className={styles.recovery}>
          <Link
            href="/my-gallery"
            target="_blank"
            rel="noopener noreferrer"
            className={styles.recoveryLink}
          >
            마이 갤러리에서 발행 여부 확인하기
          </Link>
          <button type="button" className={styles.recoveryRetry} onClick={handleRetry}>
            발행되지 않았어요. 다시 시도하기
          </button>
        </div>
      )}

      <button type="submit" className={styles.submit} disabled={isLoading || isResultUnknown}>
        {isLoading ? '발행 중...' : '포토카드 발행하기'}
      </button>
    </form>
  )
}
