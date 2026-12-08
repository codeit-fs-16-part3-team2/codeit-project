'use client'

import { useEffect, useRef, useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { SEARCH_DEBOUNCE_DELAY } from '../constants/search'
import { useDebounce } from './useDebounce'

function readLocationKey() {
  return `${window.location.pathname}?${new URLSearchParams(window.location.search)}`
}

export function useUrlSearch() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const queryString = searchParams.toString()
  const locationKey = `${pathname}?${queryString}`
  const searchQuery = (searchParams.get('q') ?? '').trim()

  const [draft, setDraft] = useState(() => ({
    value: searchQuery,
    locationKey,
    editing: false,
  }))
  const debouncedDraft = useDebounce(draft, SEARCH_DEBOUNCE_DELAY)
  const previousLocation = useRef(locationKey)
  const pendingNavigation = useRef(null)
  const replaceClearedSearch = useRef(false)

  useEffect(() => {
    const previous = previousLocation.current
    if (previous === locationKey) return

    previousLocation.current = locationKey
    const ownNavigation = pendingNavigation.current === locationKey
    pendingNavigation.current = null
    if (!ownNavigation) replaceClearedSearch.current = false

    setDraft((current) => {
      // 검색 URL로 이동하는 동안 추가로 입력한 내용은 유지한다.
      if (ownNavigation && current.locationKey === previous) {
        return {
          ...current,
          locationKey,
          editing: current.value.trim() !== searchQuery,
        }
      }

      return { value: searchQuery, locationKey, editing: false }
    })
  }, [locationKey, searchQuery])

  useEffect(() => {
    function handlePopState() {
      pendingNavigation.current = null
      replaceClearedSearch.current = false
      const params = new URLSearchParams(window.location.search)

      // 뒤로·앞으로 이동하면 대기 중인 입력보다 방문 기록의 검색어를 우선한다.
      setDraft({
        value: (params.get('q') ?? '').trim(),
        locationKey: readLocationKey(),
        editing: false,
      })
    }

    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  useEffect(() => {
    if (!draft.editing || debouncedDraft !== draft) return
    if (draft.locationKey !== locationKey) return
    if (readLocationKey() !== locationKey || pendingNavigation.current) return

    const nextQuery = debouncedDraft.value.trim()
    if (nextQuery === searchQuery) return

    const params = new URLSearchParams(queryString)
    if (nextQuery) {
      params.set('q', nextQuery)
    } else {
      params.delete('q')
    }

    const nextQueryString = params.toString()
    pendingNavigation.current = `${pathname}?${nextQueryString}`
    const url = `${pathname}${nextQueryString ? `?${nextQueryString}` : ''}${window.location.hash}`

    // 삭제로 생긴 전체 목록 기록은 다음 검색으로 교체해 이전 검색을 보존한다.
    if (replaceClearedSearch.current) {
      router.replace(url, { scroll: false })
    } else {
      router.push(url, { scroll: false })
    }
    replaceClearedSearch.current = !nextQuery
  }, [draft, debouncedDraft, locationKey, searchQuery, queryString, pathname, router])

  function setSearchInput(value) {
    setDraft({ value, locationKey, editing: true })
  }

  return {
    searchInput: draft.locationKey === locationKey ? draft.value : searchQuery,
    setSearchInput,
    searchQuery,
  }
}
