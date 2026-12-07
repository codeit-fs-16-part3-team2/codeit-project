'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/shared/queryKeys'
import { createPhotoCard } from '../api/photoCards'
import styles from './PhotoCardCreateForm.module.scss'

const grades = ['COMMON', 'RARE', 'SUPER RARE', 'LEGENDARY']
const genres = ['앨범', '특전', '팬싸', '시즌그리팅', '팬미팅', '콘서트', 'MD', '콜라보', '팬클럽', '기타']

export default function PhotoCardCreateForm() {
  const router = useRouter()
  const queryClient = useQueryClient()

  const [image, setImage] = useState(null)
  const [name, setName] = useState('')
  const [grade, setGrade] = useState('COMMON')
  const [genre, setGenre] = useState('앨범')
  const [minimumPrice, setMinimumPrice] = useState('')
  const [issuedQuantity, setIssuedQuantity] = useState('')
  const [description, setDescription] = useState('')

  const [errorMessage, setErrorMessage] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()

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

      await createPhotoCard(formData)

      // 갤러리 목록을 다시 불러와 발행한 카드가 보이게 합니다.
      queryClient.invalidateQueries({ queryKey: queryKeys.inventory.all })
      router.push('/my-gallery')
    } catch (error) {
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
          accept="image/*"
          onChange={(event) => setImage(event.target.files[0] ?? null)}
        />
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

      <button type="submit" className={styles.submit} disabled={isLoading}>
        {isLoading ? '발행 중...' : '포토카드 발행하기'}
      </button>
    </form>
  )
}