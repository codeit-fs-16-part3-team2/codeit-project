const pointBoxService = require('../services/point-box.service');
const { success } = require('../utils/http-response');

async function getStatus(req, res, next) {
  try {
    const result = await pointBoxService.getStatus(req.user.id);
    success(res, result);
  } catch (error) {
    next(error);
  }
}

async function open(req, res, next) {
  try {
    const result = await pointBoxService.open(req.user.id);
    success(res, result);
  } catch (error) {
    next(error);
  }
}

module.exports = { getStatus, open };
