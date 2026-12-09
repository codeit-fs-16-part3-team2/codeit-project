const exchangeOfferRepository = require('../repositories/exchange-offer.repository');
const { UUID_REGEX } = require('../constants/photo-card.constants');
const { toExchangeOfferDto } = require('../utils/photo-card.mapper');
const {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
  ConflictError,
} = require('../errors/app-error');

function assertPendingOffer(offer) {
  if (offer.status !== 'PENDING') {
    throw new ConflictError(
      '이미 처리된 교환 제안입니다.',
      'EXCHANGE_ALREADY_RESOLVED',
    );
  }
}

async function listExchangeOffers(listingId, viewerUserId) {
  if (!UUID_REGEX.test(listingId)) {
    throw new NotFoundError('판매글을 찾을 수 없습니다.', 'LISTING_NOT_FOUND');
  }

  const listing = await exchangeOfferRepository.findListingForOffers(listingId);
  if (!listing) {
    throw new NotFoundError('판매글을 찾을 수 없습니다.', 'LISTING_NOT_FOUND');
  }

  const isOwner = listing.inventory.userId === viewerUserId;
  if (listing.canceledAt && !isOwner) {
    throw new NotFoundError('판매글을 찾을 수 없습니다.', 'LISTING_NOT_FOUND');
  }

  const offers = await exchangeOfferRepository.findExchangeOffersByListing({
    listingId,
    proposerId: isOwner ? undefined : viewerUserId,
  });

  return {
    items: offers.map(toExchangeOfferDto),
  };
}

async function createExchangeOffer(listingId, proposerId, input) {
  if (!UUID_REGEX.test(listingId)) {
    throw new NotFoundError('판매글을 찾을 수 없습니다.', 'LISTING_NOT_FOUND');
  }

  if (!UUID_REGEX.test(input.offeredInventoryId)) {
    throw new NotFoundError('보유 카드를 찾을 수 없습니다.', 'INVENTORY_NOT_FOUND');
  }

  const creationOutcome = await exchangeOfferRepository.createExchangeOfferWithLocks({
    listingId,
    proposerId,
    offeredInventoryId: input.offeredInventoryId,
    validateListing: (listing) => {
      if (listing.inventory.userId === proposerId) {
        throw new ForbiddenError('자신의 판매글에는 교환을 제안할 수 없습니다.');
      }

      if (listing.canceledAt || listing.remainingQuantity === 0) {
        throw new ConflictError(
          '교환을 제안할 수 없는 판매글입니다.',
          'LISTING_UNAVAILABLE',
        );
      }
    },
    validateProposal: (listing, offeredInventory) => {
      if (offeredInventory.photoCardId === listing.inventory.photoCardId) {
        throw new BadRequestError(
          '판매 대상과 같은 종류의 카드로는 교환을 제안할 수 없습니다.',
          'SAME_CARD_EXCHANGE_NOT_ALLOWED',
        );
      }

      const activeListingQuantity = offeredInventory.listings.reduce(
        (sum, item) => sum + item.remainingQuantity,
        0,
      );
      const pendingExchangeQuantity = offeredInventory.exchangeOffers.length;
      const availableQuantity =
        offeredInventory.ownedQuantity -
        activeListingQuantity -
        pendingExchangeQuantity;

      if (availableQuantity < 1) {
        throw new ConflictError(
          '교환 제안에 사용할 수 있는 보유 수량이 부족합니다.',
          'INSUFFICIENT_AVAILABLE_QUANTITY',
        );
      }
    },
  });

  if (creationOutcome.status === 'LISTING_NOT_FOUND') {
    throw new NotFoundError('판매글을 찾을 수 없습니다.', 'LISTING_NOT_FOUND');
  }

  if (creationOutcome.status === 'INVENTORY_NOT_FOUND') {
    throw new NotFoundError('보유 카드를 찾을 수 없습니다.', 'INVENTORY_NOT_FOUND');
  }

  return toExchangeOfferDto(creationOutcome.offer);
}

async function approveExchangeOffer(offerId, sellerId) {
  if (!UUID_REGEX.test(offerId)) {
    throw new NotFoundError(
      '교환 제안을 찾을 수 없습니다.',
      'EXCHANGE_OFFER_NOT_FOUND',
    );
  }

  const offer = await exchangeOfferRepository.approveExchangeOfferWithLocks({
    offerId,
    validateApprove: (target) => {
      if (target.listing.inventory.userId !== sellerId) {
        throw new ForbiddenError('자신의 판매글에 받은 교환 제안만 승인할 수 있습니다.');
      }

      assertPendingOffer(target);

      if (target.listing.canceledAt || target.listing.remainingQuantity < 1) {
        throw new ConflictError(
          '승인할 수 없는 판매글입니다.',
          'LISTING_UNAVAILABLE',
        );
      }
    },
  });

  if (!offer) {
    throw new NotFoundError(
      '교환 제안을 찾을 수 없습니다.',
      'EXCHANGE_OFFER_NOT_FOUND',
    );
  }

  return toExchangeOfferDto(offer);
}

async function rejectExchangeOffer(offerId, sellerId) {
  if (!UUID_REGEX.test(offerId)) {
    throw new NotFoundError(
      '교환 제안을 찾을 수 없습니다.',
      'EXCHANGE_OFFER_NOT_FOUND',
    );
  }

  const offer = await exchangeOfferRepository.resolveExchangeOfferWithLock({
    offerId,
    nextStatus: 'REJECTED',
    validateResolve: (target) => {
      if (target.listing.inventory.userId !== sellerId) {
        throw new ForbiddenError('자신의 판매글에 받은 교환 제안만 거절할 수 있습니다.');
      }

      assertPendingOffer(target);
    },
    notification: {
      getRecipientId: (target) => target.offeredInventory.userId,
      kind: 'EXCHANGE_REJECTED',
      message: '교환 제안이 거절되었습니다.',
    },
  });

  if (!offer) {
    throw new NotFoundError(
      '교환 제안을 찾을 수 없습니다.',
      'EXCHANGE_OFFER_NOT_FOUND',
    );
  }

  return toExchangeOfferDto(offer);
}

async function cancelExchangeOffer(offerId, proposerId) {
  if (!UUID_REGEX.test(offerId)) {
    throw new NotFoundError(
      '교환 제안을 찾을 수 없습니다.',
      'EXCHANGE_OFFER_NOT_FOUND',
    );
  }

  const offer = await exchangeOfferRepository.resolveExchangeOfferWithLock({
    offerId,
    nextStatus: 'CANCELED_BY_PROPOSER',
    validateResolve: (target) => {
      if (target.offeredInventory.userId !== proposerId) {
        throw new ForbiddenError('본인이 보낸 교환 제안만 취소할 수 있습니다.');
      }

      assertPendingOffer(target);
    },
    notification: null,
  });

  if (!offer) {
    throw new NotFoundError(
      '교환 제안을 찾을 수 없습니다.',
      'EXCHANGE_OFFER_NOT_FOUND',
    );
  }

  return toExchangeOfferDto(offer);
}

module.exports = {
  listExchangeOffers,
  createExchangeOffer,
  approveExchangeOffer,
  rejectExchangeOffer,
  cancelExchangeOffer,
};
