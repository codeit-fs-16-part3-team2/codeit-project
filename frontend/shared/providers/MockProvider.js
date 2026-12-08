'use client'

import { useEffect, useState } from 'react'

const enableMock =
  process.env.NODE_ENV === 'development' &&
  process.env.NEXT_PUBLIC_ENABLE_MSW === 'true'

let workerPromise

function initializeMock() {
  // Strict Mode에서 effect가 다시 실행돼도 같은 초기화를 기다린다.
  if (!workerPromise) {
    workerPromise = import('@/mocks/browser')
      .then(({ worker }) => worker.start({ onUnhandledRequest: 'bypass' }))
      .catch((error) => {
        workerPromise = undefined
        throw error
      })
  }

  return workerPromise
}

export default function MockProvider({ children }) {
  const [ready, setReady] = useState(!enableMock)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!enableMock) return

    let active = true

    initializeMock()
      .then(() => {
        if (active) setReady(true)
      })
      .catch((error) => {
        if (active) {
          console.error('[MSW] 초기화에 실패했습니다.', error)
          setError(error)
        }
      })

    return () => {
      active = false
    }
  }, [])

  // 초기화 실패 시 실제 API로 흘려보내지 않고 원인을 확인할 수 있게 한다.
  if (error) {
    return <p role="alert">Mock API 실행에 실패했습니다. 개발자 도구 Console을 확인해 주세요.</p>
  }

  if (!ready) {
    return <p role="status">Mock API 준비 중...</p>
  }

  return children
}
