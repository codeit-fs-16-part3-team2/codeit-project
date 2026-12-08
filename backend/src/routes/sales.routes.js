const salesController = require('../controllers/sales.controller');
const { requireAuth } = require('../middlewares/auth.middleware');
const { validateQuery } = require('../middlewares/validate-request.middleware');
const { listMySalesQuerySchema } = require('../validators/sales.validator');

function registerSalesRoutes(apiRouter) {
  apiRouter.get(
    '/me/sales',
    requireAuth,
    validateQuery(listMySalesQuerySchema),
    salesController.listMySales,
  );
}

module.exports = registerSalesRoutes;
