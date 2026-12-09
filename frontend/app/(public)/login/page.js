'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { login } from '@/features/auth/api/authApi'
import { useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/shared/queryKeys'

export default function LoginPage() {
  const router = useRouter()
  const queryClient = useQueryClient()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const [errorMessage, setErrorMessage] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()

    setErrorMessage('')
    setIsLoading(true)

    try {
      const member = await login({ email, password })
      await queryClient.cancelQueries({ queryKey: queryKeys.member })
      queryClient.removeQueries({ queryKey: queryKeys.member })
      queryClient.setQueryData(queryKeys.me, member)
      router.push('/marketplace')
    } catch (error) {
      setErrorMessage(error.message)
      // 실패하면 비밀번호만 비웁니다. 이메일은 다시 치지 않게 남겨둡니다.
      setPassword('')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <main>
      <h1>로그인</h1>

      <form onSubmit={handleSubmit} noValidate>
        <label>
          이메일
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>

        <label>
          비밀번호
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>

        {errorMessage && <p>{errorMessage}</p>}

        <button type="submit" disabled={isLoading}>
          {isLoading ? '로그인 중...' : '로그인'}
        </button>
      </form>

      <p>
        계정이 없으세요? <Link href="/signup">회원가입</Link>
      </p>
    </main>
  )
}
