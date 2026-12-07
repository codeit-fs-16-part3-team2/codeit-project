const photoCardController = require('../controllers/photo-card.controller');
const { requireAuth } = require('../middlewares/auth.middleware');
const { requireAllowedOrigin } = require('../middlewares/origin.middleware');
const { parsePhotoCardUpload } = require('../middlewares/photo-card-upload.middleware');

function registerPhotoCardRoutes(apiRouter) {
  apiRouter.post(
    '/me/photocards',
    requireAllowedOrigin,
    requireAuth,
    parsePhotoCardUpload,
    photoCardController.issue,
  );
}

module.exports = registerPhotoCardRoutes;
