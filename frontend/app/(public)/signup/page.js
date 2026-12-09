'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { signup } from '@/features/auth/api/authApi'
import { requestSignupPointBox } from '@/features/point-box/utils/signupPrompt'
import Link from 'next/link'
import { useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/shared/queryKeys'

// 입력한 정보로 회원가입을 요청하고, 성공하면 회원 화면으로 이동한다.
export default function SignupPage() {
  const router = useRouter()
  const queryClient = useQueryClient()

  // 입력 칸 4개를 각각 하나의 상태로 둡니다.
  const [email, setEmail] = useState('')
  const [nickname, setNickname] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirmation, setPasswordConfirmation] = useState('')

  // 화면에 보여줄 오류 메시지
  const [errorMessage, setErrorMessage] = useState('')
  // 가입 요청을 보내는 중인지
  const [isLoading, setIsLoading] = useState(false)

  // 가입에 성공한 회원에게 마켓플레이스에서 랜덤 상자를 한 번 보여준다.
  async function handleSubmit(event) {
    event.preventDefault()

    setErrorMessage('')
    setIsLoading(true)

    try {
      const member = await signup({ email, nickname, password, passwordConfirmation })
      await queryClient.cancelQueries({ queryKey: queryKeys.member })
      queryClient.removeQueries({ queryKey: queryKeys.member })
      queryClient.setQueryData(queryKeys.me, member)
      requestSignupPointBox(member.id)
      router.push('/marketplace')
    } catch (error) {
      setErrorMessage(error.message)

      // 실패하면 비밀번호 두 칸만 비웁니다.
      // 이메일과 닉네임은 그대로 둡니다. (ISS-FE-01 완료 기준)
      setPassword('')
      setPasswordConfirmation('')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <main>
      <h1>회원가입</h1>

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
          닉네임
          <input
            type="text"
            value={nickname}
            onChange={(event) => setNickname(event.target.value)}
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

        <label>
          비밀번호 확인
          <input
            type="password"
            value={passwordConfirmation}
            onChange={(event) => setPasswordConfirmation(event.target.value)}
          />
        </label>

        {errorMessage && <p>{errorMessage}</p>}

        <button type="submit" disabled={isLoading}>
          {isLoading ? '가입 중...' : '가입하기'}
        </button>
      </form>
      <p>
        이미 계정이 있으세요? <Link href="/login">로그인</Link>
      </p>
    </main>
  )
}
