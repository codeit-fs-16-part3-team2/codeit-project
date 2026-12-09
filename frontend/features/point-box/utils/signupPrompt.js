let pendingMemberId = null

// 가입에 성공한 회원이 다음 회원 화면에서 상자를 한 번 볼 수 있게 한다.
export function requestSignupPointBox(memberId) {
  pendingMemberId = memberId
}

// 현재 회원에게 예약한 자동 노출을 확인하고, 같은 가입에서 다시 열리지 않게 지운다.
export function takeSignupPointBox(memberId) {
  if (pendingMemberId !== memberId) return false

  pendingMemberId = null
  return true
}
