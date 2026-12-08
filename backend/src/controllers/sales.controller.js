const salesService = require('../services/sales.service');
const { success } = require('../utils/http-response');

async function listMySales(req, res, next) {
  try {
    const result = await salesService.listMySales(req.user.id, req.validatedQuery);
    success(res, result);
  } catch (error) {
    next(error);
  }
}

module.exports = { listMySales };
