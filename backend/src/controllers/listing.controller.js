const listingService = require('../services/listing.service');
const { success } = require('../utils/http-response');

async function listListings(req, res, next) {
  try {
    const listingsPage = await listingService.listListings(req.validatedQuery);
    success(res, listingsPage);
  } catch (error) {
    next(error);
  }
}

async function getListingDetail(req, res, next) {
  try {
    const listingDetail = await listingService.getListingDetail(
      req.params.listingId,
      req.user.id,
    );
    success(res, listingDetail);
  } catch (error) {
    next(error);
  }
}

async function createListing(req, res, next) {
  try {
    const createdListing = await listingService.createListing(req.user.id, req.body);
    success(res, createdListing, 201);
  } catch (error) {
    next(error);
  }
}

async function purchaseListing(req, res, next) {
  try {
    const purchaseReceipt = await listingService.purchaseListing(
      req.params.listingId,
      req.user.id,
      req.body,
    );
    success(res, purchaseReceipt, 201);
  } catch (error) {
    next(error);
  }
}

async function updateListing(req, res, next) {
  try {
    const updatedListing = await listingService.updateListing(
      req.params.listingId,
      req.user.id,
      req.body,
    );
    success(res, updatedListing);
  } catch (error) {
    next(error);
  }
}

async function cancelListing(req, res, next) {
  try {
    const canceledListing = await listingService.cancelListing(
      req.params.listingId,
      req.user.id,
    );
    success(res, canceledListing);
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
