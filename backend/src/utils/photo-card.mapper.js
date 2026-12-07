function toPhotoCardDto(card) {
  return {
    id: card.id,
    name: card.name,
    minimumPrice: card.minimumPrice,
    grade: card.grade,
    issuedQuantity: card.issuedQuantity,
    genre: card.genre,
    description: card.description,
    imageUrl: card.imageUrl,
  };
}

function getListingStatus(listing) {
  if (listing.canceledAt) {
    return 'CANCELED';
  }
  if (listing.remainingQuantity === 0) {
    return 'SOLD_OUT';
  }
  return 'ACTIVE';
}

function toListingSummaryDto(listing) {
  return {
    id: listing.id,
    card: toPhotoCardDto(listing.inventory.photoCard),
    sellerNickname: listing.inventory.user.nickname,
    unitPrice: listing.unitPrice,
    remainingQuantity: listing.remainingQuantity,
    status: getListingStatus(listing),
    createdAt: listing.createdAt.toISOString(),
  };
}

function toListingDetailDto(listing, viewerUserId) {
  return {
    ...toListingSummaryDto(listing),
    wantedGrade: listing.wantedGrade,
    wantedGenre: listing.wantedGenre,
    wantedDescription: listing.wantedDescription,
    isOwner: listing.inventory.userId === viewerUserId,
    canceledAt: listing.canceledAt ? listing.canceledAt.toISOString() : null,
  };
}

function toExchangeOfferDto(offer) {
  return {
    id: offer.id,
    listingId: offer.listingId,
    proposerNickname: offer.offeredInventory.user.nickname,
    offeredCard: toPhotoCardDto(offer.offeredInventory.photoCard),
    status: offer.status,
    createdAt: offer.createdAt.toISOString(),
    resolvedAt: offer.resolvedAt ? offer.resolvedAt.toISOString() : null,
  };
}

module.exports = {
  toPhotoCardDto,
  getListingStatus,
  toListingSummaryDto,
  toListingDetailDto,
  toExchangeOfferDto,
};
