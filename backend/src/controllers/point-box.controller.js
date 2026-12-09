const pointBoxService = require('../services/point-box.service');
const { success } = require('../utils/http-response');

async function getStatus(req, res, next) {
  try {
    const boxStatus = await pointBoxService.getStatus(req.user.id);
    success(res, boxStatus);
  } catch (error) {
    next(error);
  }
}

async function open(req, res, next) {
  try {
    const openResult = await pointBoxService.open(req.user.id);
    success(res, openResult);
  } catch (error) {
    next(error);
  }
}

module.exports = { getStatus, open };
