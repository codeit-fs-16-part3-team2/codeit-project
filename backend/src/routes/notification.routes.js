const notificationController = require('../controllers/notification.controller');
const { requireAuth } = require('../middlewares/auth.middleware');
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
}

module.exports = registerNotificationRoutes;
