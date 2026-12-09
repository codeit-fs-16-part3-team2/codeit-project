function sumRemainingListingQuantity(listings) {
  return listings.reduce(
    (sum, listing) => sum + listing.remainingQuantity,
    0,
  );
}

function calculateAvailableQuantity(inventory) {
  const activeListingQuantity = sumRemainingListingQuantity(inventory.listings);
  const pendingExchangeQuantity = inventory.exchangeOffers.length;

  return (
    inventory.ownedQuantity -
    activeListingQuantity -
    pendingExchangeQuantity
  );
}

module.exports = {
  sumRemainingListingQuantity,
  calculateAvailableQuantity,
};
