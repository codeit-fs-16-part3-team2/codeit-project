'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import AuthField from '@/features/auth/components/AuthField'
import AuthForm from '@/features/auth/components/AuthForm'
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
    <AuthForm mode="login" onSubmit={handleSubmit} isLoading={isLoading} errorMessage={errorMessage}>
      <AuthField
        name="email"
        label="이메일"
        type="email"
        autoComplete="email"
        placeholder="이메일을 입력해 주세요"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
      />
      <AuthField
        name="password"
        label="비밀번호"
        type="password"
        autoComplete="current-password"
        placeholder="비밀번호를 입력해 주세요"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
      />
    </AuthForm>
  )
}
