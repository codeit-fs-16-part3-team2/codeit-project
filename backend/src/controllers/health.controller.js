const healthService = require('../services/health.service');
const { success } = require('../utils/http-response');

async function getHealth(req, res, next) {
  try {
    const healthStatus = await healthService.getHealth();
    success(res, healthStatus);
  } catch (error) {
    next(error);
  }
}

module.exports = { getHealth };
