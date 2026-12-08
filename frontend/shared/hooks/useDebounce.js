'use client'

import { useState, useEffect } from 'react'

export function useDebounce(value, delay, enabled = true) {
  const [debouncedValue, setDebouncedValue] = useState(value)

  useEffect(() => {
    if (!enabled) return

    const timer = setTimeout(() => {
      setDebouncedValue(value)
    }, delay)

    return () => clearTimeout(timer)
  }, [value, delay, enabled])

  return debouncedValue
}
