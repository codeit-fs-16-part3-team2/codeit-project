const inventoryController = require('../controllers/inventory.controller');
const { requireAuth } = require('../middlewares/auth.middleware');
const { validateQuery } = require('../middlewares/validate-request.middleware');
const { listInventoryQuerySchema } = require('../validators/inventory.validator');

function registerInventoryRoutes(apiRouter) {
  apiRouter.get(
    '/me/inventory',
    requireAuth,
    validateQuery(listInventoryQuerySchema),
    inventoryController.getMyInventory,
  );
}

module.exports = registerInventoryRoutes;
