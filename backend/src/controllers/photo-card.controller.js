const photoCardService = require('../services/photo-card.service');
const { success } = require('../utils/http-response');

async function issue(req, res, next) {
  try {
    const issuance = await photoCardService.issue(
      req.user.id,
      req.photoCardInput,
    );
    success(res, issuance, 201);
  } catch (error) {
    next(error);
  }
}

module.exports = { issue };
