const authRepository = require('../repositories/auth.repository');
const { hashSessionToken, getSessionToken } = require('../utils/session-cookie');
const {
  UnauthorizedError,
  ConflictError,
  UnsupportedMediaTypeError,
} = require('../errors/app-error');

async function requireAuth(req, res, next) {
  res.set('Cache-Control', 'no-store');

  try {
    const token = getSessionToken(req);
    if (!token) {
      throw new UnauthorizedError('로그인이 필요합니다.');
    }

    const session = await authRepository.findValidSessionByTokenHash(hashSessionToken(token));
    if (!session) {
      throw new UnauthorizedError('로그인이 필요합니다.');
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
        throw new ConflictError('이미 로그인된 상태입니다.', 'ALREADY_AUTHENTICATED');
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
    return next(
      new UnsupportedMediaTypeError(
        'JSON 본문을 application/json 형식으로 보내야 합니다.',
      ),
    );
  }

  return next();
}

module.exports = { requireAuth, requireGuest, requireJson };
