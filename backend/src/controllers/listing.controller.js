const listingService = require('../services/listing.service');
const { success } = require('../utils/http-response');

async function listListings(req, res, next) {
  try {
    const result = await listingService.listListings(req.validatedQuery);
    success(res, result);
  } catch (error) {
    next(error);
  }
}

async function getListingDetail(req, res, next) {
  try {
    const result = await listingService.getListingDetail(
      req.params.listingId,
      req.user.id,
    );
    success(res, result);
  } catch (error) {
    next(error);
  }
}

async function createListing(req, res, next) {
  try {
    const result = await listingService.createListing(req.user.id, req.body);
    success(res, result, 201);
  } catch (error) {
    next(error);
  }
}

async function purchaseListing(req, res, next) {
  try {
    const result = await listingService.purchaseListing(
      req.params.listingId,
      req.user.id,
      req.body,
    );
    success(res, result, 201);
  } catch (error) {
    next(error);
  }
}

async function updateListing(req, res, next) {
  try {
    const result = await listingService.updateListing(
      req.params.listingId,
      req.user.id,
      req.body,
    );
    success(res, result);
  } catch (error) {
    next(error);
  }
}

async function cancelListing(req, res, next) {
  try {
    const result = await listingService.cancelListing(
      req.params.listingId,
      req.user.id,
    );
    success(res, result);
  } catch (error) {
    next(error);
  }
}

module.exports = {
  listListings,
  getListingDetail,
  createListing,
  purchaseListing,
  updateListing,
  cancelListing,
};
