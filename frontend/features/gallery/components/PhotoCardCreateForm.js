'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useQueryClient } from '@tanstack/react-query'
import { useMe } from '@/features/auth/hooks/useMe'
import { isMutationOutcomeUnknown } from '@/shared/api/client'
import { queryKeys } from '@/shared/queryKeys'
import { createPhotoCard } from '../api/photoCards'
import styles from './PhotoCardCreateForm.module.scss'

const grades = ['COMMON', 'RARE', 'SUPER RARE', 'LEGENDARY']
const genres = ['앨범', '특전', '팬싸', '시즌그리팅', '팬미팅', '콘서트', 'MD', '콜라보', '팬클럽', '기타']

export default function PhotoCardCreateForm() {
  const router = useRouter()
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
  const [isLoading, setIsLoading] = useState(false)
  const [isResultUnknown, setIsResultUnknown] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()

    // 사진을 고르지 않았으면 서버에 보내지 않는다.
    if (!image) {
      setErrorMessage('사진을 선택해 주세요.')
      return
    }

    // 이름이 비었거나 공백뿐이면 보내지 않는다.
    if (name.trim() === '') {
      setErrorMessage('카드 이름을 입력해 주세요.')
      return
    }

    // 가격은 0부터 10000까지만 보낼 수 있다.
    const price = Number(minimumPrice)
    if (minimumPrice === '' || price < 0 || price > 10000) {
      setErrorMessage('장당 최소 가격은 0에서 10000 사이로 입력해 주세요.')
      return
    }

    // 발행량은 1장부터 10장까지만 보낼 수 있다.
    const quantity = Number(issuedQuantity)
    if (quantity < 1 || quantity > 10) {
      setErrorMessage('총 발행량은 1에서 10 사이로 입력해 주세요.')
      return
    }

    // 회원 정보를 아직 못 불러왔으면 보내지 않는다.
    if (!me) {
      setErrorMessage('회원 정보를 불러오는 중입니다. 잠시 후 다시 시도해 주세요.')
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
    setIsLoading(true)

    try {
      // 사진과 글자를 함께 담는 상자를 만듭니다.
      const formData = new FormData()
      formData.append('image', image)
      formData.append('name', name)
      formData.append('grade', grade)
      formData.append('genre', genre)
      formData.append('minimumPrice', minimumPrice)
      formData.append('issuedQuantity', issuedQuantity)
      formData.append('description', description)

      await createPhotoCard(formData, { isCurrentSession })

      // 그 사이 세션이 바뀌었으면 아무것도 하지 않는다.
      if (!isCurrentSession()) return

      // 갤러리 목록을 다시 불러와 발행한 카드가 보이게 합니다.
      queryClient.invalidateQueries({ queryKey: queryKeys.inventory.all })
      router.push('/my-gallery')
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

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <label className={styles.field}>
        <span className={styles.label}>사진</span>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(event) => setImage(event.target.files[0] ?? null)}
        />
        <span className={styles.hint}>JPEG · PNG · WebP, 5MB 이하</span>
      </label>

      <label className={styles.field}>
        <span className={styles.label}>카드 이름</span>
        <input
          type="text"
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </label>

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
        />
      </label>

      <label className={styles.field}>
        <span className={styles.label}>총 발행량</span>
        <input
          type="number"
          min="1"
          max="10"
          value={issuedQuantity}
          onChange={(event) => setIssuedQuantity(event.target.value)}
        />
      </label>

      <label className={styles.field}>
        <span className={styles.label}>카드 설명</span>
        <textarea
          rows={4}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />
      </label>

      {errorMessage && <p className={styles.error}>{errorMessage}</p>}

      <button type="submit" className={styles.submit} disabled={isLoading || isResultUnknown}>
        {isLoading ? '발행 중...' : '포토카드 발행하기'}
      </button>
    </form>
  )
}