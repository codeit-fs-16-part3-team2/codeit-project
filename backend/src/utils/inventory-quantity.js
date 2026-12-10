function sumRemainingListingQuantity(listings) {
  return listings.reduce(
    (sum, listing) => sum + listing.remainingQuantity,
    0,
  );
}

function calculateAvailableQuantity(inventory) {
  const activeListingQuantity =
    typeof inventory.activeListingQuantity === 'number'
      ? inventory.activeListingQuantity
      : sumRemainingListingQuantity(inventory.listings);
  const pendingExchangeQuantity =
    typeof inventory.pendingExchangeQuantity === 'number'
      ? inventory.pendingExchangeQuantity
      : inventory.exchangeOffers.length;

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
