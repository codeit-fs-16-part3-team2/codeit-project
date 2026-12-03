const authController = require('../controllers/auth.controller');
const { requireAuth, requireGuest, requireJson } = require('../middlewares/auth.middleware');
const { requireAllowedOrigin } = require('../middlewares/origin.middleware');
const { validateBody } = require('../middlewares/validate-request.middleware');
const { signupSchema, loginSchema } = require('../validators/auth.validator');

function registerAuthRoutes(apiRouter) {
  apiRouter.post(
    '/auth/signup',
    requireAllowedOrigin,
    requireJson,
    validateBody(signupSchema),
    requireGuest,
    authController.signup,
  );
  apiRouter.post(
    '/auth/login',
    requireAllowedOrigin,
    requireJson,
    validateBody(loginSchema),
    requireGuest,
    authController.login,
  );
  apiRouter.post('/auth/logout', requireAllowedOrigin, requireAuth, authController.logout);
  apiRouter.get('/me', requireAuth, authController.getMe);
}

module.exports = registerAuthRoutes;
