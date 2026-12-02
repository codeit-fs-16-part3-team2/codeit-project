const crypto = require('crypto');

const SESSION_COOKIE_NAME = 'session';
const SESSION_DURATION_MS = 24 * 60 * 60 * 1000;

function createSessionToken() {
  return crypto.randomBytes(32).toString('base64url');
}

function hashSessionToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function getCookieValue(req, name) {
  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) return null;

  const cookie = cookieHeader
    .split(';')
    .map((item) => item.trim())
    .find((item) => item.startsWith(`${name}=`));

  return cookie ? decodeURIComponent(cookie.slice(name.length + 1)) : null;
}

function getSessionToken(req) {
  return getCookieValue(req, SESSION_COOKIE_NAME);
}

function getSessionCookie(token) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=86400${secure}`;
}

function getExpiredSessionCookie() {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `${SESSION_COOKIE_NAME}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`;
}

module.exports = {
  SESSION_COOKIE_NAME,
  SESSION_DURATION_MS,
  createSessionToken,
  hashSessionToken,
  getSessionToken,
  getSessionCookie,
  getExpiredSessionCookie,
};
