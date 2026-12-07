const pointBoxController = require('../controllers/point-box.controller');
const { requireAuth } = require('../middlewares/auth.middleware');
const { requireAllowedOrigin } = require('../middlewares/origin.middleware');

function registerPointBoxRoutes(apiRouter) {
  apiRouter.get('/me/point-box', requireAuth, pointBoxController.getStatus);
  apiRouter.post(
    '/me/point-box/open',
    requireAllowedOrigin,
    requireAuth,
    pointBoxController.open,
  );
}

module.exports = registerPointBoxRoutes;
