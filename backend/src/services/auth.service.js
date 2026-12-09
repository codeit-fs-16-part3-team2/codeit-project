const bcrypt = require('bcryptjs');
const authRepository = require('../repositories/auth.repository');
const {
  SESSION_DURATION_MS,
  createSessionToken,
  hashSessionToken,
} = require('../utils/session-cookie');
const { UnauthorizedError } = require('../errors/app-error');

function toMember(user) {
  return {
    id: user.id,
    email: user.email,
    nickname: user.nickname,
    pointBalance: user.pointBalance,
  };
}

async function signup(input) {
  const passwordHash = await bcrypt.hash(input.password, 12);
  const token = createSessionToken();
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);

  const user = await authRepository.signup({
    email: input.email,
    nickname: input.nickname,
    passwordHash,
    tokenHash: hashSessionToken(token),
    expiresAt,
  });

  return { member: toMember(user), token };
}

async function login(input) {
  const user = await authRepository.findUserByEmail(input.email);

  if (!user) {
    throw new UnauthorizedError(
      '이메일 또는 비밀번호가 올바르지 않습니다.',
      'INVALID_CREDENTIALS',
    );
  }

  const passwordMatches = await bcrypt.compare(input.password, user.passwordHash);
  if (!passwordMatches) {
    throw new UnauthorizedError(
      '이메일 또는 비밀번호가 올바르지 않습니다.',
      'INVALID_CREDENTIALS',
    );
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
    throw new UnauthorizedError('로그인이 필요합니다.');
  }

  await authRepository.deleteSessionByTokenHash(hashSessionToken(token));
  return { loggedOut: true };
}

async function getValidSession(token) {
  return authRepository.findValidSessionByTokenHash(hashSessionToken(token));
}

function getMe(user) {
  return toMember(user);
}

module.exports = { signup, login, logout, getValidSession, getMe };
