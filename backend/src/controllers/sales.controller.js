const salesService = require('../services/sales.service');
const { success } = require('../utils/http-response');

async function listMySales(req, res, next) {
  try {
    const salesPage = await salesService.listMySales(
      req.user.id,
      req.validatedQuery,
    );
    success(res, salesPage);
  } catch (error) {
    next(error);
  }
}

module.exports = { listMySales };
