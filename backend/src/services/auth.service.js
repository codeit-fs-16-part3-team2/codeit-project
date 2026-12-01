const bcrypt = require('bcryptjs');
const authRepository = require('../repositories/auth.repository');
const {
  SESSION_DURATION_MS,
  createSessionToken,
  hashSessionToken,
} = require('../utils/session-cookie');

function createError(code, message, status) {
  const error = new Error(message);
  error.code = code;
  error.status = status;
  return error;
}

function validateSignup(input) {
  const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
  const nickname = typeof input.nickname === 'string' ? input.nickname : '';
  const password = typeof input.password === 'string' ? input.password : '';
  const passwordConfirmation =
    typeof input.passwordConfirmation === 'string' ? input.passwordConfirmation : '';

  if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    nickname.length < 2 ||
    nickname.length > 12 ||
    password.length < 8 ||
    password.length > 32 ||
    /\s/.test(password) ||
    password !== passwordConfirmation
  ) {
    throw createError('VALIDATION_ERROR', '가입 입력값을 확인해 주세요.', 400);
  }

  return { email, nickname, password };
}

function validateLogin(input) {
  const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
  const password = typeof input.password === 'string' ? input.password : '';

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !password) {
    throw createError('VALIDATION_ERROR', '로그인 입력값을 확인해 주세요.', 400);
  }

  return { email, password };
}

function toMember(user) {
  return {
    id: user.id,
    email: user.email,
    nickname: user.nickname,
    pointBalance: user.pointBalance,
  };
}

async function signup(input) {
  const validated = validateSignup(input);
  const passwordHash = await bcrypt.hash(validated.password, 12);
  const token = createSessionToken();
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);

  const user = await authRepository.signup({
    email: validated.email,
    nickname: validated.nickname,
    passwordHash,
    tokenHash: hashSessionToken(token),
    expiresAt,
  });

  return { member: toMember(user), token };
}

async function login(input) {
  const validated = validateLogin(input);
  const user = await authRepository.findUserByEmail(validated.email);

  if (!user || !(await bcrypt.compare(validated.password, user.passwordHash))) {
    throw createError('INVALID_CREDENTIALS', '이메일 또는 비밀번호가 올바르지 않습니다.', 401);
  }

  const token = createSessionToken();
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);
  await authRepository.createLoginSession({
    userId: user.id,
    tokenHash: hashSessionToken(token),
    expiresAt,
  });

  return { member: toMember(user), token };
}

async function logout(token) {
  if (!token) {
    throw createError('AUTH_REQUIRED', '로그인이 필요합니다.', 401);
  }

  await authRepository.deleteSessionByTokenHash(hashSessionToken(token));
  return { loggedOut: true };
}

function getMe(user) {
  return toMember(user);
}

module.exports = { signup, login, logout, getMe };
