const { failure } = require('../utils/http-response');
const logger = require('../utils/logger');
const { AppError, BadRequestError } = require('../errors/app-error');
const { ZodError } = require('zod');

function maskIdentifier(value) {
  if (typeof value !== 'string' || value.length === 0) {
    return undefined;
  }

  const maskPart = (part) => {
    const characters = Array.from(part);
    if (characters.length <= 1) return '*';
    if (characters.length === 2) return `${characters[0]}*`;
    return `${characters[0]}***${characters[characters.length - 1]}`;
  };

  const atIndex = value.lastIndexOf('@');
  if (atIndex > 0) {
    const localPart = value.slice(0, atIndex);
    const domain = value.slice(atIndex + 1);
    const lastDotIndex = domain.lastIndexOf('.');
    if (lastDotIndex > 0) {
      return `${maskPart(localPart)}@${maskPart(domain.slice(0, lastDotIndex))}${domain.slice(lastDotIndex)}`;
    }
    return `${maskPart(localPart)}@${maskPart(domain)}`;
  }

  return maskPart(value);
}

function requestContext(req) {
  return {
    method: req.method,
    path: req.path,
    ip: req.ip,
    userAgent: req.get('user-agent') || '',
    identifier: maskIdentifier(req.user?.email || req.body?.email || req.user?.nickname),
  };
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    logger.error('error_after_response_started', {
      ...requestContext(req),
      cause: error.cause?.message,
      stack: error.stack,
      causeStack: error.cause instanceof Error ? error.cause.stack : undefined,
    });
    return next(error);
  }

  if (error instanceof SyntaxError && error.status >= 400 && error.status < 500) {
    error = new BadRequestError('요청 본문이 올바른 JSON 형식이 아닙니다.', 'VALIDATION_ERROR');
  }

  if (error instanceof ZodError) {
    error = new BadRequestError('요청 입력값을 확인해 주세요.', 'VALIDATION_ERROR');
  }

  const isAppError = error instanceof AppError;
  const status = isAppError ? error.status : 500;
  const code = isAppError ? error.code : 'INTERNAL_ERROR';
  const message = isAppError ? error.message : '서버의 예기치 않은 오류가 발생했습니다.';

  if (status === 401 || status === 403) {
    logger.warn('security_event', {
      errorCode: code,
      ...requestContext(req),
    });
  } else if (status === 500) {
    logger.error('unhandled_error', {
      ...requestContext(req),
      cause: error.cause?.message,
      stack: error.stack,
      causeStack: error.cause instanceof Error ? error.cause.stack : undefined,
    });
  }

  return failure(res, code, message, status);
}

module.exports = { errorHandler };
