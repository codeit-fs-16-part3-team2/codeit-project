const { failure } = require('../utils/http-response');

function notFoundHandler(req, res) {
  return failure(res, 'NOT_FOUND', '요청한 경로를 찾을 수 없습니다.', 404);
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  const status = error.status || 500;
  const code = error.code || 'INTERNAL_ERROR';
  const message = status === 500
    ? '서버의 예기치 않은 오류가 발생했습니다.'
    : error.message;

  return failure(res, code, message, status);
}

module.exports = { notFoundHandler, errorHandler };
