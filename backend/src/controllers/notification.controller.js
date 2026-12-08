const notificationService = require('../services/notification.service');
const { success } = require('../utils/http-response');

async function getMyNotifications(req, res, next) {
  try {
    const result = await notificationService.getMyNotifications(
      req.user.id,
      req.validatedQuery,
    );
    success(res, result);
  } catch (error) {
    next(error);
  }
}

module.exports = { getMyNotifications };
