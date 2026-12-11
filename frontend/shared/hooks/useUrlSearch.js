'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import {
  SEARCH_SUGGESTION_DEBOUNCE_DELAY,
  SEARCH_SUGGESTION_COMPOSITION_DEBOUNCE_DELAY,
} from '../constants/search'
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
  const [isFocused, setIsFocused] = useState(false)

  const [draft, setDraft] = useState(() => ({
    value: searchQuery,
    locationKey,
    editing: false,
    composing: false,
    keepResults: false,
  }))
  const isComposing = useRef(false)
  const inputValue = useRef(searchQuery)
  const suggestionDebounceDelay = draft.composing
    ? SEARCH_SUGGESTION_COMPOSITION_DEBOUNCE_DELAY
    : SEARCH_SUGGESTION_DEBOUNCE_DELAY
  // 입력값만 디바운스해, 이미 조회한 값은 조합 종료 후에도 같은 후보 키를 유지한다.
  const debouncedInput = useDebounce(
    draft.value,
    suggestionDebounceDelay,
    draft.editing,
  )
  const previousLocation = useRef(locationKey)
  const pendingNavigation = useRef(null)
  const ownNavigations = useRef(new Set())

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
      isComposing.current = false
      inputValue.current = searchQuery
    }

    setDraft((current) => {
      // 검색 URL로 이동하는 동안 추가로 입력한 내용은 유지한다.
      if (ownNavigation) {
        return {
          ...current,
          locationKey,
          editing: current.composing || current.value.trim() !== searchQuery,
        }
      }

      return { value: searchQuery, locationKey, editing: false, composing: false, keepResults: false }
    })
  }, [locationKey, searchQuery, isNavigating])

  useEffect(() => {
    function handlePopState() {
      pendingNavigation.current = null
      ownNavigations.current.clear()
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
        keepResults: false,
      })
    }

    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  function setSearchInput(value) {
    const composing = isComposing.current
    // 검색 확정 직후 URL 반영 전에도 제출한 q를 기준으로 입력 복귀를 판정한다.
    const currentKey = pendingNavigation.current ?? locationKey
    const confirmedQuery = (new URLSearchParams(currentKey.slice(currentKey.indexOf('?') + 1)).get('q') ?? '').trim()
    const editing = composing || value.trim() !== confirmedQuery
    inputValue.current = value
    setDraft((current) => {
      // compositionEnd 직후 같은 값의 onChange가 와도 상태를 다시 갱신하지 않는다.
      if (current.value === value && current.locationKey === locationKey
        && current.editing === editing && current.composing === composing) return current

      return { value, locationKey, editing, composing, keepResults: editing }
    })
  }

  function handleCompositionStart(event) {
    isComposing.current = true
    // 조합 중 목록 확정은 막고, 후보 조회는 입력값의 디바운스로 제한한다.
    setSearchInput(event.currentTarget.value)
  }

  function handleCompositionEnd(event) {
    isComposing.current = false
    // onChange의 발생 순서와 무관하게 완성된 값과 조합 종료를 반영한다.
    setSearchInput(event.currentTarget.value)
  }

  function handleChange(event) {
    // compositionStart의 통지 순서에만 의존하지 않고 실제 입력 이벤트도 확인한다.
    if (event.nativeEvent.isComposing) isComposing.current = true
    setSearchInput(event.currentTarget.value)
  }

  function handleBlur(event) {
    // 포커스를 옮길 때 입력창의 최신 값을 보존한다.
    setIsFocused(false)
    isComposing.current = false
    setSearchInput(event.currentTarget.value)
  }

  function handleKeyDown(event) {
    // IME 확정용 Enter는 검색 제출로 처리하지 않는다(keyCode는 일부 브라우저 보완).
    if (event.key === 'Enter' && (
      isComposing.current || event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229
    )) {
      event.preventDefault()
    }
  }

  function confirmSearch(value = inputValue.current) {
    if (isComposing.current) return

    const nextQuery = value.trim()
    inputValue.current = nextQuery
    setDraft({ value: nextQuery, locationKey, editing: false, composing: false, keepResults: false })
    updateSearchParams({
      q: nextQuery,
      cursor: null,
      ...(resetPageOnSearch ? { page: null } : {}),
    }, { scroll: false })
  }

  function handleSearchSubmit(event) {
    event.preventDefault()
    confirmSearch()
  }

  // 미확정 입력은 유지하고, 필터·정렬·페이지 변경만 URL에 반영한다.
  function updateSearchParams(changes, { scroll = true } = {}) {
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

    // 필터·정렬 변경은 확정된 q로 조회하되, 입력창의 미확정 검색어는 보존한다.
    // 검색 입력 대기와 목록 표시 보류를 분리해 새 조건의 응답을 화면에 반영한다.
    if (!Object.hasOwn(changes, 'q')) {
      setDraft((current) => ({ ...current, keepResults: false }))
    }

    // 같은 훅이 시작한 이동으로 기록해 아직 입력 중인 검색어를 보존한다.
    pendingNavigation.current = nextKey
    ownNavigations.current.add(nextKey)
    const url = `${pathname}${nextQueryString ? `?${nextQueryString}` : ''}${window.location.hash}`
    startNavigation(() => {
      router.push(url, { scroll })
    })
  }

  const isDebouncing = draft.editing && debouncedInput !== draft.value
  // 비활성 상태에는 빈 검색어의 별도 키로 이동해 이전 후보 요청도 취소한다.
  const suggestionQuery = isFocused && draft.editing && !isDebouncing && draft.value.trim() !== searchQuery
    && !isNavigating && draft.locationKey === locationKey ? draft.value.trim() : ''

  return {
    searchInputProps: {
      // 검색 URL이 반영된 순간에도 최신 입력을 이전 q로 덮어쓰지 않는다.
      value: draft.value,
      onChange: handleChange,
      onCompositionStart: handleCompositionStart,
      onCompositionEnd: handleCompositionEnd,
      onFocus: () => setIsFocused(true),
      onBlur: handleBlur,
      onKeyDown: handleKeyDown,
    },
    onSearchSubmit: handleSearchSubmit,
    onSuggestionSelect: confirmSearch,
    suggestionQuery,
    searchQuery,
    // 입력 상태: 미확정 검색어·조합이 남아 있는지 나타내며, 목록 동작을 직접 막지 않는다.
    isSearchPending: draft.editing || draft.composing,
    // 목록 상태: 입력 중 기존 목록을 보존하거나 URL 이동을 기다릴 때만 동작을 보류한다.
    isKeepingResults: isNavigating || (draft.editing && draft.keepResults),
    searchParams,
    updateSearchParams,
  }
}
