'use client'

import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { CancelledError, onlineManager, useQueryClient } from '@tanstack/react-query'
import { isMutationOutcomeUnknown } from '@/shared/api/client'
import { queryKeys } from '@/shared/queryKeys'
import { useOpenPointBox, usePointBoxStatus } from '../hooks/usePointBox'
import { takeSignupPointBox } from '../utils/signupPrompt'
import styles from './PointBoxMenu.module.scss'

const PROMPT_DISMISSAL_MS = 60 * 60 * 1000

const boxOptions = [
  { id: 'blue', label: '파란 상자', small: [98, 76], medium: [165, 128], large: [246, 191] },
  { id: 'purple', label: '보라 상자', small: [90, 79], medium: [150, 133], large: [224, 199] },
  { id: 'pink', label: '분홍 상자', small: [98, 76], medium: [165, 128], large: [246, 191] },
]

const rewardArtwork = { id: 'reward', small: [240, 229], large: [340, 325] }

// 브라우저가 화면 크기에 맞는 원본 PNG를 골라 받도록 한다.
function PointBoxArtwork({ artwork, className }) {
  const { id, small, medium, large } = artwork

  return (
    <picture className={className}>
      <source
        media={medium ? '(min-width: 1024px)' : '(min-width: 768px)'}
        srcSet={`/point-box/${id}-lg.png`}
        width={large[0]}
        height={large[1]}
      />
      {medium && (
        <source
          media="(min-width: 768px)"
          srcSet={`/point-box/${id}-md.png`}
          width={medium[0]}
          height={medium[1]}
        />
      )}
      <img src={`/point-box/${id}-sm.png`} alt="" width={small[0]} height={small[1]} />
    </picture>
  )
}

// 다음 이용 시각까지 남은 초를 계산한다.
function getRemainingSeconds(nextEligibleAt) {
  return Math.max(0, Math.ceil((Date.parse(nextEligibleAt) - Date.now()) / 1000))
}

// 서버가 알려 준 시각을 기준으로 화면의 분과 초를 갱신한다.
function PointBoxCountdown({ nextEligibleAt }) {
  const [remainingSeconds, setRemainingSeconds] = useState(() => getRemainingSeconds(nextEligibleAt))

  useEffect(() => {
    // 실제 시각으로 계산해 백그라운드에서 돌아와도 남은 시간이 밀리지 않게 한다.
    function updateRemainingTime() {
      const seconds = getRemainingSeconds(nextEligibleAt)
      setRemainingSeconds(seconds)
      if (seconds === 0) clearInterval(timer)
    }

    const timer = setInterval(updateRemainingTime, 1000)
    return () => clearInterval(timer)
  }, [nextEligibleAt])

  return (
    <p className={styles.countdown}>
      다음 기회까지 남은 시간
      <time dateTime={nextEligibleAt}>
        {Math.floor(remainingSeconds / 60)}분 {remainingSeconds % 60}초
      </time>
    </p>
  )
}

// 온라인 상태가 바뀌면 개봉 버튼을 갱신한다.
function getPointBoxOnlineStatus() {
  return onlineManager.isOnline()
}

// 오류 원인에 따라 회원에게 보여줄 개봉 안내를 정한다.
function getOpenErrorMessage(error) {
  if (!error || error instanceof CancelledError || error.code === 'AUTH_REQUIRED') return null
  if (error.code === 'POINT_BOX_COOLDOWN') return '아직 상자를 다시 열 수 없어요.'
  if (isMutationOutcomeUnknown(error)) return '개봉 결과를 확인하지 못했어요. 현재 잔액과 상자 상태를 확인해 주세요.'

  return error.message
}

function hasSeenPointBoxPrompt(key) {
  try {
    const expiresAt = Number(sessionStorage.getItem(key))
    return Number.isFinite(expiresAt) && expiresAt > Date.now()
  } catch {
    return false
  }
}

function rememberPointBoxPrompt(key, seen) {
  try {
    if (!seen) {
      sessionStorage.removeItem(key)
    } else if (!hasSeenPointBoxPrompt(key)) {
      sessionStorage.setItem(key, String(Date.now() + PROMPT_DISMISSAL_MS))
    }
  } catch {
    // 저장소를 사용할 수 없어도 상자 상태 조회와 수동 개봉은 계속 진행한다.
  }
}

// 회원 헤더에서 모달을 열고, 서버가 확인한 상자 상태와 개봉 결과를 표시한다.
export default function PointBoxMenu({ member, memberError, refetchMember }) {
  const queryClient = useQueryClient()
  const dialogRef = useRef(null)
  const openingRef = useRef(false)
  const checkedReloadRef = useRef(false)
  const titleId = useId()
  const dialogId = useId()
  const isOnline = useSyncExternalStore(onlineManager.subscribe, getPointBoxOnlineStatus, getPointBoxOnlineStatus)
  const [isOpen, setIsOpen] = useState(false)
  const [selectedBox, setSelectedBox] = useState(null)
  const [portalTarget, setPortalTarget] = useState(null)
  const openBox = useOpenPointBox()
  const receipt = openBox.data
  const status = usePointBoxStatus()
  const memberId = member.id
  const promptKey = `point-box:seen:${memberId}`
  const isEligible = status.data?.eligible === true && !status.isError
  const nextEligibleAt = status.data?.eligible === false ? status.data.nextEligibleAt : null
  const hasCheckedStatus = status.isFetchedAfterMount && status.isSuccess && status.fetchStatus === 'idle'

  // 모바일에서 헤더가 숨겨진 화면에도 모달을 표시할 수 있게 한다.
  useEffect(() => {
    setPortalTarget(document.body)
  }, [])

  const showDialog = useCallback(() => {
    const dialog = dialogRef.current
    if (!dialog || dialog.open) return

    dialog.showModal()
    setIsOpen(true)
  }, [])

  // 가입으로 예약된 첫 상자는 기존대로 회원 화면에 들어오면 보여준다.
  useEffect(() => {
    if (!portalTarget || !takeSignupPointBox(memberId)) return
    showDialog()
  }, [memberId, portalTarget, showDialog])

  useEffect(() => {
    if (nextEligibleAt) rememberPointBoxPrompt(promptKey, false)
  }, [nextEligibleAt, promptKey])

  // 새로고침 직후에만 자동으로 열고, 최근 한 시간 안에 안내했다면 생략한다.
  useEffect(() => {
    if (!portalTarget || !hasCheckedStatus || checkedReloadRef.current) return
    checkedReloadRef.current = true

    const navigation = performance.getEntriesByType('navigation')[0]
    const isReload = navigation?.type === 'reload' && new URL(navigation.name).pathname === location.pathname
    if (!isReload || !isEligible || dialogRef.current.open || hasSeenPointBoxPrompt(promptKey)) return

    showDialog()
    rememberPointBoxPrompt(promptKey, true)
  }, [hasCheckedStatus, isEligible, portalTarget, promptKey, showDialog])

  function handleShow() {
    showDialog()
    void status.refetch({ cancelRefetch: false })
  }

  // Esc로 들어오는 기본 닫기 요청을 막아 닫기 버튼으로만 닫히게 한다.
  function handleCancel(event) {
    event.preventDefault()
  }

  function handleClose() {
    if (isEligible) rememberPointBoxPrompt(promptKey, true)
    dialogRef.current.close()
    setIsOpen(false)
    setSelectedBox(null)
    if (openBox.isSuccess) openBox.reset()
  }

  // 상태 조회에 실패했을 때 서버에서 상자 상태를 다시 가져온다.
  function handleRefreshStatus() {
    void status.refetch()
  }

  // 결과 확인 중 잔액 조회에 실패했다면 회원 정보를 다시 가져온다.
  function handleRefreshMember() {
    void refetchMember()
  }

  const canOpen = isOnline && isEligible && status.fetchStatus === 'idle' && !openBox.isPending
  // 서버가 개봉 가능 상태를 반환하면 이전 보상 화면을 닫고 상자 선택을 보여준다.
  const showResult = receipt && nextEligibleAt === receipt.nextEligibleAt
  const openError = openBox.error?.code === 'POINT_BOX_COOLDOWN' && canOpen
    ? null
    : getOpenErrorMessage(openBox.error)

  // 상자를 고르는 동안 선택만 저장한다. 개봉은 선택완료 버튼에서 요청한다.
  function handleSelectBox(event) {
    if (!canOpen) return

    setSelectedBox(event.target.value)
  }

  // 선택한 상자가 있고 개봉할 수 있을 때만 요청을 한 번 전송한다.
  async function handleOpenBox() {
    if (!selectedBox || !canOpen || !onlineManager.isOnline() || openingRef.current) return

    const memberQuery = queryClient.getQueryCache().find({ queryKey: queryKeys.me, exact: true })

    // 응답이 돌아왔을 때 같은 회원 세션인지 확인한다.
    function isCurrentSession() {
      return queryClient.getQueryCache().find({ queryKey: queryKeys.me, exact: true }) === memberQuery &&
        queryClient.getQueryData(queryKeys.me)?.id === memberId
    }

    if (!isCurrentSession()) return

    openingRef.current = true

    try {
      await openBox.mutateAsync({ isCurrentSession })
      if (isCurrentSession()) rememberPointBoxPrompt(promptKey, false)
      setSelectedBox(null)
    } catch {
      // 개봉 Hook의 오류 상태가 화면 메시지와 재조회 처리를 맡는다.
    } finally {
      openingRef.current = false
    }
  }

  return (
    <>
      <button
        type="button"
        className={styles.trigger}
        aria-haspopup="dialog"
        aria-controls={dialogId}
        aria-expanded={isOpen}
        aria-label={isEligible ? '랜덤 포인트, 수령 가능' : undefined}
        onClick={handleShow}
      >
        랜덤 포인트
        {isEligible && <span className={styles.availableBadge} aria-hidden="true">!</span>}
      </button>
      {portalTarget && createPortal(
        <dialog
          ref={dialogRef}
          id={dialogId}
          className={showResult ? `${styles.dialog} ${styles.resultDialog}` : styles.dialog}
          aria-labelledby={titleId}
          onCancel={handleCancel}
        >
          <button type="button" className={styles.close} aria-label="닫기" onClick={handleClose}>
            <span aria-hidden="true">×</span>
          </button>
          <h2 id={titleId} className={styles.title}>랜덤<span>포인트</span></h2>
          {showResult ? (
            <div className={styles.result} role="status">
              <PointBoxArtwork artwork={rewardArtwork} className={styles.rewardArtwork} />
              <p className={styles.reward}><strong>{receipt.awardedPoints}P</strong> 획득!</p>
              <p className={styles.balance}>개봉 직후 잔액 {receipt.pointBalance.toLocaleString('ko-KR')}P</p>
            </div>
          ) : (
            <>
              <p className={styles.description}>
                1시간마다 돌아오는 기회!<br />
                랜덤 상자 뽑기를 통해 포인트를 획득하세요!
              </p>
              {!status.data && status.isFetching && <p role="status">상자 상태를 확인하고 있어요.</p>}
            </>
          )}
          {isOpen && nextEligibleAt && (
            <PointBoxCountdown key={nextEligibleAt} nextEligibleAt={nextEligibleAt} />
          )}
          {isOpen && !showResult && (
            <fieldset className={styles.boxes} disabled={!canOpen} aria-label="랜덤 상자 선택">
              {boxOptions.map((box) => (
                <label key={box.id} className={styles.box} data-dimmed={Boolean(selectedBox && selectedBox !== box.id)}>
                  <input
                    type="radio"
                    name={dialogId}
                    value={box.id}
                    aria-label={box.label}
                    checked={selectedBox === box.id}
                    onChange={handleSelectBox}
                  />
                  <PointBoxArtwork artwork={box} className={styles.boxArtwork} />
                </label>
              ))}
            </fieldset>
          )}
          {!isOnline && <p role="status">인터넷에 연결되면 상자를 열 수 있어요.</p>}
          {openError && <p role="alert">{openError}</p>}
          {openError && isMutationOutcomeUnknown(openBox.error) && !memberError && (
            <p>현재 잔액 {member.pointBalance.toLocaleString('ko-KR')}P</p>
          )}
          {status.isError && status.error?.code !== 'AUTH_REQUIRED' && (
            <div>
              <p role="alert">상자 상태를 불러오지 못했어요.</p>
              <button type="button" className={styles.secondary} onClick={handleRefreshStatus} disabled={status.isFetching}>
                상태 다시 불러오기
              </button>
            </div>
          )}
          {memberError && (
            <div>
              <p role="alert">현재 잔액을 불러오지 못했어요.</p>
              <button type="button" className={styles.secondary} onClick={handleRefreshMember}>
                잔액 다시 불러오기
              </button>
            </div>
          )}
          {!showResult && selectedBox && (
            <button type="button" className={styles.open} onClick={handleOpenBox} disabled={!canOpen}>
              {openBox.isPending ? '상자 여는 중...' : '선택완료'}
            </button>
          )}
        </dialog>,
        portalTarget,
      )}
    </>
  )
}
