const express = require('express');
const registerAuthRoutes = require('./auth.routes');
const registerHealthRoutes = require('./health.routes');
const registerInventoryRoutes = require('./inventory.routes');
const registerListingRoutes = require('./listing.routes');
const registerPointBoxRoutes = require('./point-box.routes');
const { NotFoundError } = require('../errors/app-error');

const apiRouter = express.Router();

registerHealthRoutes(apiRouter);
registerAuthRoutes(apiRouter);
registerInventoryRoutes(apiRouter);
registerListingRoutes(apiRouter);
registerPointBoxRoutes(apiRouter);

apiRouter.use((req, _res, next) => {
  next(new NotFoundError('요청한 경로를 찾을 수 없습니다.'));
});

module.exports = apiRouter;
