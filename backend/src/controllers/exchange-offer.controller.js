const exchangeOfferService = require('../services/exchange-offer.service');
const { success } = require('../utils/http-response');

async function listExchangeOffers(req, res, next) {
  try {
    const exchangeOffers = await exchangeOfferService.listExchangeOffers(
      req.params.listingId,
      req.user.id,
    );
    success(res, exchangeOffers);
  } catch (error) {
    next(error);
  }
}

async function createExchangeOffer(req, res, next) {
  try {
    const createdOffer = await exchangeOfferService.createExchangeOffer(
      req.params.listingId,
      req.user.id,
      req.body,
    );
    success(res, createdOffer, 201);
  } catch (error) {
    next(error);
  }
}

async function approveExchangeOffer(req, res, next) {
  try {
    const approvedOffer = await exchangeOfferService.approveExchangeOffer(
      req.params.offerId,
      req.user.id,
    );
    success(res, approvedOffer);
  } catch (error) {
    next(error);
  }
}

async function rejectExchangeOffer(req, res, next) {
  try {
    const rejectedOffer = await exchangeOfferService.rejectExchangeOffer(
      req.params.offerId,
      req.user.id,
    );
    success(res, rejectedOffer);
  } catch (error) {
    next(error);
  }
}

async function cancelExchangeOffer(req, res, next) {
  try {
    const canceledOffer = await exchangeOfferService.cancelExchangeOffer(
      req.params.offerId,
      req.user.id,
    );
    success(res, canceledOffer);
  } catch (error) {
    next(error);
  }
}

module.exports = {
  listExchangeOffers,
  createExchangeOffer,
  approveExchangeOffer,
  rejectExchangeOffer,
  cancelExchangeOffer,
};
