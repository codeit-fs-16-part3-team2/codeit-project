const express = require('express');
const registerAuthRoutes = require('./auth.routes');
const registerHealthRoutes = require('./health.routes');
const registerInventoryRoutes = require('./inventory.routes');
const registerSalesRoutes = require('./sales.routes');
const registerListingRoutes = require('./listing.routes');
const registerExchangeOfferRoutes = require('./exchange-offer.routes');
const registerPhotoCardRoutes = require('./photo-card.routes');
const { photoCardImageDirectory } = require('../config/photo-card-storage');
const registerPointBoxRoutes = require('./point-box.routes');
const registerNotificationRoutes = require('./notification.routes');
const { NotFoundError } = require('../errors/app-error');

const apiRouter = express.Router();

apiRouter.use(
  '/uploads',
  express.static(photoCardImageDirectory, {
    dotfiles: 'deny',
    index: false,
  }),
);

registerHealthRoutes(apiRouter);
registerAuthRoutes(apiRouter);
registerPhotoCardRoutes(apiRouter);
registerInventoryRoutes(apiRouter);
registerSalesRoutes(apiRouter);
registerListingRoutes(apiRouter);
registerExchangeOfferRoutes(apiRouter);
registerPointBoxRoutes(apiRouter);
registerNotificationRoutes(apiRouter);

apiRouter.use((req, _res, next) => {
  next(new NotFoundError('요청한 경로를 찾을 수 없습니다.'));
});

module.exports = apiRouter;
