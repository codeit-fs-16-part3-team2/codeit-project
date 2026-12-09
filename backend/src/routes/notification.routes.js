const notificationController = require('../controllers/notification.controller');
const { requireAuth } = require('../middlewares/auth.middleware');
const { requireAllowedOrigin } = require('../middlewares/origin.middleware');
const { validateQuery } = require('../middlewares/validate-request.middleware');
const {
  listNotificationsQuerySchema,
} = require('../validators/notification.validator');

function registerNotificationRoutes(apiRouter) {
  apiRouter.get(
    '/me/notifications',
    requireAuth,
    validateQuery(listNotificationsQuerySchema),
    notificationController.getMyNotifications,
  );
  apiRouter.patch(
    '/me/notifications/:notificationId/read',
    requireAllowedOrigin,
    requireAuth,
    notificationController.markNotificationRead,
  );
}

module.exports = registerNotificationRoutes;
