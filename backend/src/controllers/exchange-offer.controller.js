const exchangeOfferService = require('../services/exchange-offer.service');
const { success } = require('../utils/http-response');

async function listExchangeOffers(req, res, next) {
  try {
    const result = await exchangeOfferService.listExchangeOffers(
      req.params.listingId,
      req.user.id,
    );
    success(res, result);
  } catch (error) {
    next(error);
  }
}

async function createExchangeOffer(req, res, next) {
  try {
    const result = await exchangeOfferService.createExchangeOffer(
      req.params.listingId,
      req.user.id,
      req.body,
    );
    success(res, result, 201);
  } catch (error) {
    next(error);
  }
}

async function approveExchangeOffer(req, res, next) {
  try {
    const result = await exchangeOfferService.approveExchangeOffer(
      req.params.offerId,
      req.user.id,
    );
    success(res, result);
  } catch (error) {
    next(error);
  }
}

async function rejectExchangeOffer(req, res, next) {
  try {
    const result = await exchangeOfferService.rejectExchangeOffer(
      req.params.offerId,
      req.user.id,
    );
    success(res, result);
  } catch (error) {
    next(error);
  }
}

async function cancelExchangeOffer(req, res, next) {
  try {
    const result = await exchangeOfferService.cancelExchangeOffer(
      req.params.offerId,
      req.user.id,
    );
    success(res, result);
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
