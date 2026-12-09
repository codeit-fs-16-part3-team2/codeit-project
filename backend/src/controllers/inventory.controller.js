const inventoryService = require('../services/inventory.service');
const { success } = require('../utils/http-response');

async function getMyInventory(req, res, next) {
  try {
    const result = await inventoryService.getMyInventory(req.user.id, req.validatedQuery);
    success(res, result);
  } catch (error) {
    next(error);
  }
}

module.exports = { getMyInventory };
