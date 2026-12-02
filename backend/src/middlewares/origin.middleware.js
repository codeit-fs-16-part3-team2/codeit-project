function createError(code, message, status) {
  const error = new Error(message);
  error.code = code;
  error.status = status;
  return error;
}

function requireAllowedOrigin(req, res, next) {
  if (!['POST', 'PATCH'].includes(req.method)) {
    return next();
  }
  res.set('Cache-Control', 'no-store');

  const allowedOrigin = process.env.WEB_ORIGIN || 'http://localhost:3000';
  const origin = req.headers.origin;

  if (!origin || origin !== allowedOrigin) {
    return next(createError('ORIGIN_NOT_ALLOWED', '허용되지 않은 요청 출처입니다.', 403));
  }

  return next();
}

module.exports = { requireAllowedOrigin };
