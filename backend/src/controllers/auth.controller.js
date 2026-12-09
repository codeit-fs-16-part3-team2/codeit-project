const authService = require('../services/auth.service');
const { success } = require('../utils/http-response');
const {
  getSessionToken,
  getSessionCookie,
  getExpiredSessionCookie,
} = require('../utils/session-cookie');

async function signup(req, res, next) {
  try {
    const signupResult = await authService.signup(req.body || {});
    res.set('Set-Cookie', getSessionCookie(signupResult.token));
    success(res, signupResult.member, 201);
  } catch (error) {
    next(error);
  }
}

async function login(req, res, next) {
  try {
    const loginResult = await authService.login(req.body || {});
    res.set('Set-Cookie', getSessionCookie(loginResult.token));
    success(res, loginResult.member);
  } catch (error) {
    next(error);
  }
}

async function logout(req, res, next) {
  try {
    const token = getSessionToken(req);
    const logoutResult = await authService.logout(token);
    res.set('Set-Cookie', getExpiredSessionCookie());
    success(res, logoutResult);
  } catch (error) {
    next(error);
  }
}

async function getMe(req, res, next) {
  try {
    success(res, authService.getMe(req.user));
  } catch (error) {
    next(error);
  }
}

module.exports = { signup, login, logout, getMe };
