const listingController = require('../controllers/listing.controller');
const { requireAuth, requireJson } = require('../middlewares/auth.middleware');
const { requireAllowedOrigin } = require('../middlewares/origin.middleware');
const {
  validateBody,
  validateQuery,
} = require('../middlewares/validate-request.middleware');
const {
  createListingSchema,
  listListingsQuerySchema,
} = require('../validators/listing.validator');

function registerListingRoutes(apiRouter) {
  apiRouter.get(
    '/listings',
    requireAuth,
    validateQuery(listListingsQuerySchema),
    listingController.listListings,
  );
  apiRouter.get('/listings/:listingId', requireAuth, listingController.getListingDetail);
  apiRouter.post(
    '/listings',
    requireAllowedOrigin,
    requireAuth,
    requireJson,
    validateBody(createListingSchema),
    listingController.createListing,
  );
}

module.exports = registerListingRoutes;
