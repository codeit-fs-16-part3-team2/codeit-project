const { ForbiddenError } = require('../errors/app-error');

function requireAllowedOrigin(req, res, next) {
  if (!['POST', 'PATCH'].includes(req.method)) {
    return next();
  }
  res.set('Cache-Control', 'no-store');

  const allowedOrigin = process.env.WEB_ORIGIN || 'http://localhost:3000';
  const origin = req.headers.origin;

  if (!origin || origin !== allowedOrigin) {
    return next(new ForbiddenError('허용되지 않은 요청 출처입니다.', 'ORIGIN_NOT_ALLOWED'));
  }

  return next();
}

module.exports = { requireAllowedOrigin };
