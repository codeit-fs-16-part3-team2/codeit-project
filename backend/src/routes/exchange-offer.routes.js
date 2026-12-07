const exchangeOfferController = require('../controllers/exchange-offer.controller');
const { requireAuth, requireJson } = require('../middlewares/auth.middleware');
const { requireAllowedOrigin } = require('../middlewares/origin.middleware');
const { validateBody } = require('../middlewares/validate-request.middleware');
const { createExchangeOfferSchema } = require('../validators/exchange-offer.validator');

function registerExchangeOfferRoutes(apiRouter) {
  apiRouter.get(
    '/listings/:listingId/exchange-offers',
    requireAuth,
    exchangeOfferController.listExchangeOffers,
  );
  apiRouter.post(
    '/listings/:listingId/exchange-offers',
    requireAllowedOrigin,
    requireAuth,
    requireJson,
    validateBody(createExchangeOfferSchema),
    exchangeOfferController.createExchangeOffer,
  );
  apiRouter.post(
    '/exchange-offers/:offerId/approve',
    requireAllowedOrigin,
    requireAuth,
    exchangeOfferController.approveExchangeOffer,
  );
  apiRouter.post(
    '/exchange-offers/:offerId/reject',
    requireAllowedOrigin,
    requireAuth,
    exchangeOfferController.rejectExchangeOffer,
  );
  apiRouter.post(
    '/exchange-offers/:offerId/cancel',
    requireAllowedOrigin,
    requireAuth,
    exchangeOfferController.cancelExchangeOffer,
  );
}

module.exports = registerExchangeOfferRoutes;
