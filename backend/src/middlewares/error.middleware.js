const { failure } = require('../utils/http-response');

function notFoundHandler(req, res) {
  return failure(res, 'NOT_FOUND', '요청한 경로를 찾을 수 없습니다.', 404);
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  if (error instanceof SyntaxError && error.status >= 400 && error.status < 500) {
    return failure(res, 'VALIDATION_ERROR', '요청 본문이 올바른 JSON 형식이 아닙니다.', 400);
  }

  const status = error.status || 500;
  const code = error.code || 'INTERNAL_ERROR';
  const message = status === 500
    ? '서버의 예기치 않은 오류가 발생했습니다.'
    : error.message;

  return failure(res, code, message, status);
}

module.exports = { notFoundHandler, errorHandler };
