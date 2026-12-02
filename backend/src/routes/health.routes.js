const { getHealth } = require('../controllers/health.controller');

function registerHealthRoutes(apiRouter) {
  apiRouter.get('/health', getHealth);
}

module.exports = registerHealthRoutes;
