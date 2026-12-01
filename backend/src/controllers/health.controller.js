const healthService = require('../services/health.service');
const { success } = require('../utils/http-response');

async function getHealth(req, res, next) {
  try {
    const data = await healthService.getHealth();
    success(res, data);
  } catch (error) {
    next(error);
  }
}

module.exports = { getHealth };
