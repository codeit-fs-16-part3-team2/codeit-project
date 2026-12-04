// 가짜 회원 목록입니다. 실제 서버의 DB 역할을 합니다.
// 중복 가입을 시험해 볼 수 있도록 한 명을 미리 넣어둡니다.
let users = [
  {
    id: '1',
    email: 'test@test.com',
    nickname: '테스트',
    password: 'test1234',
    pointBalance: 10,
  },
]

// 지금 로그인한 회원입니다. 로그인하지 않았으면 null입니다.
// 실제 서버의 '세션' 역할을 합니다.
let currentUser = null

// 실패를 알릴 때 쓰는 함수입니다.
// 명세(api.md)에 따라 code로 어떤 실패인지 구분합니다.
function createError(code, message) {
  const error = new Error(message)
  error.code = code
  return error
}

// 실제 서버처럼 잠깐 기다립니다. 0.3초.
// 로딩 중 표시가 잘 되는지 눈으로 확인하려고 넣습니다.
function wait() {
  return new Promise((resolve) => setTimeout(resolve, 300))
}

// 화면에 돌려줄 회원 정보입니다.
// 비밀번호는 절대 돌려주지 않습니다. 명세의 '회원' 필드만 담습니다.
function toMember(user) {
  return {
    id: user.id,
    email: user.email,
    nickname: user.nickname,
    pointBalance: user.pointBalance,
  }
}

// 회원가입 — POST /api/auth/signup
export async function signup({ email, nickname, password, passwordConfirmation }) {
  await wait()

  if (currentUser) {
    throw createError('ALREADY_AUTHENTICATED', '이미 로그인한 상태입니다.')
  }

  // 입력 검사 (ISS-COMMON-01에서 확정한 규칙)
  const emailParts = email.split('@')

  if (
    emailParts.length !== 2 ||
    emailParts[0] === '' ||
    !emailParts[1].includes('.')
  ) {
    throw createError('VALIDATION_ERROR', '이메일 형식이 올바르지 않습니다.')
  }

  if (nickname.length < 2 || nickname.length > 12) {
    throw createError('VALIDATION_ERROR', '닉네임은 2~12자로 입력해 주세요.')
  }

  if (password.length < 8 || password.length > 32) {
    throw createError('VALIDATION_ERROR', '비밀번호는 8~32자로 입력해 주세요.')
  }
  if (
    password.includes(' ') ||
    password.includes('\t') ||
    password.includes('\n')
  ) {   
    throw createError('VALIDATION_ERROR', '비밀번호에 공백을 쓸 수 없습니다.')
  }
  
  if (password !== passwordConfirmation) {
    throw createError('VALIDATION_ERROR', '비밀번호가 일치하지 않습니다.')
  }

  // 중복 검사. 이메일은 대소문자를 구분하지 않습니다.
  const sameEmail = users.find(
    (user) => user.email.toLowerCase() === email.toLowerCase()
  )
  if (sameEmail) {
    throw createError('EMAIL_IN_USE', '이미 사용 중인 이메일입니다.')
  }

  const sameNickname = users.find((user) => user.nickname === nickname)
  if (sameNickname) {
    throw createError('NICKNAME_IN_USE', '이미 사용 중인 닉네임입니다.')
  }

  // 가입 성공. 보너스 10P를 주고 바로 로그인시킵니다.
  const newUser = {
    id: String(users.length + 1),
    email,
    nickname,
    password,
    pointBalance: 10,
  }
  users.push(newUser)
  currentUser = newUser

  return toMember(newUser)
}

// 로그인 — POST /api/auth/login
export async function login({ email, password }) {
  await wait()

  if (currentUser) {
    throw createError('ALREADY_AUTHENTICATED', '이미 로그인한 상태입니다.')
  }

  const found = users.find(
    (user) =>
      user.email.toLowerCase() === email.toLowerCase() &&
      user.password === password
  )

  if (!found) {
    // 이메일이 틀렸는지 비밀번호가 틀렸는지 알려주지 않습니다.
    throw createError('INVALID_CREDENTIALS', '이메일 또는 비밀번호를 확인해 주세요.')
  }

  currentUser = found
  return toMember(found)
}

// 로그아웃 — POST /api/auth/logout
export async function logout() {
  await wait()
  currentUser = null
  return { loggedOut: true }
}

// 내 정보 — GET /api/me
// 로그인 상태를 확인하는 데 씁니다.
export async function getMe() {
  await wait()

  if (!currentUser) {
    throw createError('AUTH_REQUIRED', '로그인이 필요합니다.')
  }

  return toMember(currentUser)
}

