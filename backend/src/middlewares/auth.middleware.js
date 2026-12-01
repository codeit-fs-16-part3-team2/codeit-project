const authRepository = require('../repositories/auth.repository');
const { hashSessionToken, getSessionToken } = require('../utils/session-cookie');

function createError(code, message, status) {
  const error = new Error(message);
  error.code = code;
  error.status = status;
  return error;
}

async function requireAuth(req, res, next) {
  res.set('Cache-Control', 'no-store');

  try {
    const token = getSessionToken(req);
    if (!token) {
      throw createError('AUTH_REQUIRED', '로그인이 필요합니다.', 401);
    }

    const session = await authRepository.findValidSessionByTokenHash(hashSessionToken(token));
    if (!session) {
      throw createError('AUTH_REQUIRED', '로그인이 필요합니다.', 401);
    }

    req.user = session.user;
    req.session = session;
    res.set('Cache-Control', 'no-store');
    next();
  } catch (error) {
    next(error);
  }
}

async function requireGuest(req, res, next) {
  try {
    const token = getSessionToken(req);
    if (token) {
      const session = await authRepository.findValidSessionByTokenHash(hashSessionToken(token));
      if (session) {
        throw createError('ALREADY_AUTHENTICATED', '이미 로그인된 상태입니다.', 409);
      }
    }

    res.set('Cache-Control', 'no-store');
    next();
  } catch (error) {
    next(error);
  }
}

function requireJson(req, res, next) {
  if (!req.is('application/json')) {
    const error = new Error('JSON 본문을 application/json 형식으로 보내야 합니다.');
    error.code = 'UNSUPPORTED_MEDIA_TYPE';
    error.status = 415;
    return next(error);
  }

  return next();
}

module.exports = { requireAuth, requireGuest, requireJson };
