'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { SEARCH_COMPOSITION_DEBOUNCE_DELAY, SEARCH_DEBOUNCE_DELAY } from '../constants/search'
import { useDebounce } from './useDebounce'

function readLocationKey() {
  return `${window.location.pathname}?${new URLSearchParams(window.location.search)}`
}

export function useUrlSearch({ resetPageOnSearch = false } = {}) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const queryString = searchParams.toString()
  const locationKey = `${pathname}?${queryString}`
  const searchQuery = (searchParams.get('q') ?? '').trim()
  const [isNavigating, startNavigation] = useTransition()

  const [draft, setDraft] = useState(() => ({
    value: searchQuery,
    locationKey,
    editing: false,
    composing: false,
  }))
  const isComposing = useRef(false)
  const inputValue = useRef(searchQuery)
  // 마지막 음절의 조합이 유지돼도 입력이 멈추면 현재 표시값으로 검색한다.
  // 타이머가 끝났다는 이유로 실제 IME 조합 상태를 해제하지는 않는다.
  const debouncedDraft = useDebounce(
    draft,
    draft.composing ? SEARCH_COMPOSITION_DEBOUNCE_DELAY : SEARCH_DEBOUNCE_DELAY,
  )
  const previousLocation = useRef(locationKey)
  const pendingNavigation = useRef(null)
  const ownNavigations = useRef(new Set())
  const replaceClearedSearch = useRef(false)

  useEffect(() => {
    const previous = previousLocation.current
    const ownNavigation = ownNavigations.current.has(locationKey)

    // A → B → A가 한 번에 처리되면 URL은 그대로여도 탐색은 완료된다.
    // URL 변경에만 의존하지 않고 완료 시 대기 상태를 해제해야 다음 검색이 실행된다.
    if (!isNavigating || (previous !== locationKey && !ownNavigation)) {
      pendingNavigation.current = null
      ownNavigations.current.clear()
    }

    if (previous === locationKey) return
    previousLocation.current = locationKey
    if (!ownNavigation) {
      replaceClearedSearch.current = false
      isComposing.current = false
      inputValue.current = searchQuery
    }

    setDraft((current) => {
      // 검색 URL로 이동하는 동안 추가로 입력한 내용은 유지한다.
      if (ownNavigation) {
        return {
          ...current,
          locationKey,
          editing: current.value.trim() !== searchQuery,
        }
      }

      return { value: searchQuery, locationKey, editing: false, composing: false }
    })
  }, [locationKey, searchQuery, isNavigating])

  useEffect(() => {
    function handlePopState() {
      pendingNavigation.current = null
      ownNavigations.current.clear()
      replaceClearedSearch.current = false
      isComposing.current = false
      const params = new URLSearchParams(window.location.search)
      const value = (params.get('q') ?? '').trim()
      inputValue.current = value

      // 뒤로·앞으로 이동하면 대기 중인 입력보다 방문 기록의 검색어를 우선한다.
      setDraft({
        value,
        locationKey: readLocationKey(),
        editing: false,
        composing: false,
      })
    }

    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  useEffect(() => {
    // 다음 입력 이벤트의 상태 갱신 전에는 이전 타이머의 값으로 이동하지 않는다.
    if (isComposing.current !== draft.composing || inputValue.current !== draft.value) return
    if (!draft.editing || debouncedDraft !== draft) return
    if (draft.locationKey !== locationKey) return
    if (readLocationKey() !== locationKey || isNavigating || pendingNavigation.current) return

    const nextQuery = debouncedDraft.value.trim()
    if (nextQuery === searchQuery) return

    const params = new URLSearchParams(queryString)
    if (resetPageOnSearch) {
      params.delete('page')
    }
    if (nextQuery) {
      params.set('q', nextQuery)
    } else {
      params.delete('q')
    }

    const nextQueryString = params.toString()
    pendingNavigation.current = `${pathname}?${nextQueryString}`
    ownNavigations.current.add(pendingNavigation.current)
    const url = `${pathname}${nextQueryString ? `?${nextQueryString}` : ''}${window.location.hash}`

    // 삭제로 생긴 전체 목록 기록은 다음 검색으로 교체해 이전 검색을 보존한다.
    const replace = replaceClearedSearch.current
    startNavigation(() => {
      if (replace) {
        router.replace(url, { scroll: false })
      } else {
        router.push(url, { scroll: false })
      }
    })
    replaceClearedSearch.current = !nextQuery
  }, [draft, debouncedDraft, locationKey, searchQuery, queryString, pathname, router, isNavigating, startNavigation, resetPageOnSearch])

  function setSearchInput(value) {
    const composing = isComposing.current
    inputValue.current = value
    setDraft((current) => {
      // compositionEnd 직후 같은 값의 onChange가 와도 타이머를 다시 예약하지 않는다.
      if (current.value === value && current.locationKey === locationKey
        && current.editing && current.composing === composing) return current

      return { value, locationKey, editing: true, composing }
    })
  }

  function handleCompositionStart(event) {
    isComposing.current = true
    // 새 draft로 기존 타이머를 취소하고, 이후 입력마다 대기 시간을 다시 센다.
    setSearchInput(event.currentTarget.value)
  }

  function handleCompositionEnd(event) {
    isComposing.current = false
    // 마지막 onChange가 먼저 발생한 브라우저에서도 완성된 값으로 다시 디바운스한다.
    setSearchInput(event.currentTarget.value)
  }

  function handleChange(event) {
    // compositionStart의 통지 순서에만 의존하지 않고 실제 입력 이벤트도 확인한다.
    if (event.nativeEvent.isComposing) isComposing.current = true
    setSearchInput(event.currentTarget.value)
  }

  function handleBlur(event) {
    // 포커스를 옮길 때 입력창의 최신 값을 보존한다.
    isComposing.current = false
    setSearchInput(event.currentTarget.value)
  }

  // 검색 입력의 디바운스를 유지하면서 같은 화면의 필터·정렬·페이지 URL도 갱신한다.
  function updateSearchParams(changes) {
    // 연속 선택 시 아직 반영 중인 URL에도 다음 변경을 합쳐 조건 유실을 막는다.
    const currentKey = pendingNavigation.current ?? readLocationKey()
    const params = new URLSearchParams(currentKey.slice(currentKey.indexOf('?') + 1))
    for (const [name, value] of Object.entries(changes)) {
      if (value === undefined || value === null || value === '') {
        params.delete(name)
      } else {
        params.set(name, value)
      }
    }

    const nextQueryString = params.toString()
    const nextKey = `${pathname}?${nextQueryString}`
    if (nextKey === currentKey) return

    // 같은 훅이 시작한 이동으로 기록해 아직 입력 중인 검색어를 보존한다.
    pendingNavigation.current = nextKey
    ownNavigations.current.add(nextKey)
    replaceClearedSearch.current = false
    const url = `${pathname}${nextQueryString ? `?${nextQueryString}` : ''}${window.location.hash}`
    startNavigation(() => {
      router.push(url, { scroll: true })
    })
  }

  return {
    searchInputProps: {
      // 검색 URL이 반영된 순간에도 최신 입력을 이전 q로 덮어쓰지 않는다.
      value: draft.value,
      onChange: handleChange,
      onCompositionStart: handleCompositionStart,
      onCompositionEnd: handleCompositionEnd,
      onBlur: handleBlur,
    },
    searchQuery,
    // 입력·디바운스·URL 반영이 끝나기 전에는 중간 검색 결과를 확정하지 않는다.
    isSearchPending: isNavigating || (
      draft.locationKey === locationKey && draft.editing && (
        debouncedDraft !== draft || draft.value.trim() !== searchQuery
      )
    ),
    searchParams,
    updateSearchParams,
  }
}
