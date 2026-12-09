const listingRepository = require('../repositories/listing.repository');
const {
  UUID_REGEX,
  MIN_PRICE,
  MAX_PRICE,
} = require('../constants/photo-card.constants');
const {
  toListingSummaryDto,
  toListingDetailDto,
} = require('../utils/photo-card.mapper');
const {
  BadRequestError,
  NotFoundError,
  ConflictError,
  ForbiddenError,
} = require('../errors/app-error');

function encodeListingCursor(listing, sort) {
  const cursorPayload =
    sort === 'priceAsc' || sort === 'priceDesc'
      ? { sort, unitPrice: listing.unitPrice, id: listing.id }
      : { sort, createdAt: listing.createdAt.toISOString(), id: listing.id };

  return Buffer.from(JSON.stringify(cursorPayload), 'utf8').toString('base64url');
}

function decodeListingCursor(cursor, expectedSort) {
  try {
    const raw = Buffer.from(cursor, 'base64url').toString('utf8');
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      parsed.sort !== expectedSort ||
      typeof parsed.id !== 'string' ||
      !UUID_REGEX.test(parsed.id)
    ) {
      return null;
    }

    if (expectedSort === 'priceAsc' || expectedSort === 'priceDesc') {
      if (
        !Number.isInteger(parsed.unitPrice) ||
        parsed.unitPrice < MIN_PRICE ||
        parsed.unitPrice > MAX_PRICE
      ) {
        return null;
      }
      return { unitPrice: parsed.unitPrice, id: parsed.id };
    }

    if (typeof parsed.createdAt !== 'string') {
      return null;
    }

    const createdAt = new Date(parsed.createdAt);
    if (Number.isNaN(createdAt.getTime())) {
      return null;
    }

    return { createdAt, id: parsed.id };
  } catch {
    return null;
  }
}

async function listListings(query) {
  let listingCursor = null;
  if (query.cursor !== undefined) {
    listingCursor = decodeListingCursor(query.cursor, query.sort);
    if (!listingCursor) {
      throw new BadRequestError('유효하지 않은 커서입니다.', 'VALIDATION_ERROR');
    }
  }

  const matchedListings = await listingRepository.findListings({
    q: query.q,
    filterBy: query.filterBy,
    filterValue: query.filterValue,
    sort: query.sort,
    cursor: listingCursor,
    limit: query.limit,
  });

  const hasMore = matchedListings.length > query.limit;
  const currentPageListings = hasMore
    ? matchedListings.slice(0, query.limit)
    : matchedListings;
  const nextCursor = hasMore
    ? encodeListingCursor(
        currentPageListings[currentPageListings.length - 1],
        query.sort,
      )
    : null;

  return {
    items: currentPageListings.map(toListingSummaryDto),
    nextCursor,
  };
}

async function getListingDetail(listingId, viewerUserId) {
  if (!UUID_REGEX.test(listingId)) {
    throw new NotFoundError('판매글을 찾을 수 없습니다.', 'LISTING_NOT_FOUND');
  }

  const listing = await listingRepository.findListingById(listingId);
  if (!listing) {
    throw new NotFoundError('판매글을 찾을 수 없습니다.', 'LISTING_NOT_FOUND');
  }

  const isOwner = listing.inventory.userId === viewerUserId;
  if (listing.canceledAt && !isOwner) {
    throw new NotFoundError('판매글을 찾을 수 없습니다.', 'LISTING_NOT_FOUND');
  }

  return toListingDetailDto(listing, viewerUserId);
}

async function createListing(userId, input) {
  if (!UUID_REGEX.test(input.inventoryId)) {
    throw new NotFoundError('보유 카드를 찾을 수 없습니다.', 'INVENTORY_NOT_FOUND');
  }

  const listing = await listingRepository.createListingWithInventoryLock({
    inventoryId: input.inventoryId,
    userId,
    prepareListingData: (inventory) => {
      if (input.unitPrice < inventory.photoCard.minimumPrice) {
        throw new BadRequestError(
          '판매 가격은 카드 최소 가격 이상이어야 합니다.',
          'VALIDATION_ERROR',
        );
      }

      const activeListingQuantity = inventory.listings.reduce(
        (sum, item) => sum + item.remainingQuantity,
        0,
      );
      const pendingExchangeQuantity = inventory.exchangeOffers.length;
      const availableQuantity =
        inventory.ownedQuantity - activeListingQuantity - pendingExchangeQuantity;

      if (input.quantity > availableQuantity) {
        throw new ConflictError(
          '판매 등록에 사용할 수 있는 보유 수량이 부족합니다.',
          'INSUFFICIENT_AVAILABLE_QUANTITY',
        );
      }

      return {
        inventoryId: inventory.id,
        unitPrice: input.unitPrice,
        remainingQuantity: input.quantity,
        wantedGrade: input.wantedGrade ?? null,
        wantedGenre: input.wantedGenre ?? null,
        wantedDescription: input.wantedDescription ?? null,
      };
    },
  });

  if (!listing) {
    throw new NotFoundError('보유 카드를 찾을 수 없습니다.', 'INVENTORY_NOT_FOUND');
  }

  return toListingDetailDto(listing, userId);
}

async function purchaseListing(listingId, buyerId, input) {
  if (!UUID_REGEX.test(listingId)) {
    throw new NotFoundError('판매글을 찾을 수 없습니다.', 'LISTING_NOT_FOUND');
  }

  const purchase = await listingRepository.purchaseListingWithLocks({
    listingId,
    buyerId,
    quantity: input.quantity,
    preparePurchase: (listing, buyerPointBalance) => {
      if (!listing) {
        throw new NotFoundError('판매글을 찾을 수 없습니다.', 'LISTING_NOT_FOUND');
      }

      if (listing.inventory.userId === buyerId) {
        throw new ForbiddenError('자신의 판매글은 구매할 수 없습니다.');
      }

      if (listing.canceledAt || listing.remainingQuantity === 0) {
        throw new ConflictError('판매할 수 없는 판매글입니다.', 'LISTING_UNAVAILABLE');
      }

      if (listing.unitPrice !== input.expectedUnitPrice) {
        throw new ConflictError(
          '판매 가격이 변경되었습니다. 최신 가격을 확인해 주세요.',
          'PRICE_CHANGED',
        );
      }

      if (input.quantity > listing.remainingQuantity) {
        throw new ConflictError(
          '판매 잔여 수량이 부족합니다.',
          'INSUFFICIENT_STOCK',
        );
      }

      const totalPrice = listing.unitPrice * input.quantity;
      if (buyerPointBalance < totalPrice) {
        throw new ConflictError(
          '구매에 필요한 포인트가 부족합니다.',
          'INSUFFICIENT_POINTS',
        );
      }

      return totalPrice;
    },
  });

  if (!purchase) {
    throw new NotFoundError('판매글을 찾을 수 없습니다.', 'LISTING_NOT_FOUND');
  }

  return purchase;
}

function assertMutableOwnerListing(listing, userId, forbiddenMessage, unavailableMessage) {
  if (listing.inventory.userId !== userId) {
    throw new ForbiddenError(forbiddenMessage);
  }

  if (listing.canceledAt || listing.remainingQuantity === 0) {
    throw new ConflictError(unavailableMessage, 'LISTING_UNAVAILABLE');
  }
}

async function updateListing(listingId, userId, input) {
  if (!UUID_REGEX.test(listingId)) {
    throw new NotFoundError('판매글을 찾을 수 없습니다.', 'LISTING_NOT_FOUND');
  }

  const updated = await listingRepository.updateListingWithLock({
    listingId,
    prepareUpdateData: (listing) => {
      assertMutableOwnerListing(
        listing,
        userId,
        '자신의 판매글만 수정할 수 있습니다.',
        '수정할 수 없는 판매글입니다.',
      );

      if (
        input.unitPrice !== undefined &&
        input.unitPrice < listing.inventory.photoCard.minimumPrice
      ) {
        throw new BadRequestError(
          '판매 가격은 카드 최소 가격 이상이어야 합니다.',
          'VALIDATION_ERROR',
        );
      }

      const listingChanges = {};
      if (input.unitPrice !== undefined) {
        listingChanges.unitPrice = input.unitPrice;
      }
      if (input.wantedGrade !== undefined) {
        listingChanges.wantedGrade = input.wantedGrade;
      }
      if (input.wantedGenre !== undefined) {
        listingChanges.wantedGenre = input.wantedGenre;
      }
      if (input.wantedDescription !== undefined) {
        listingChanges.wantedDescription = input.wantedDescription;
      }
      return listingChanges;
    },
  });

  if (!updated) {
    throw new NotFoundError('판매글을 찾을 수 없습니다.', 'LISTING_NOT_FOUND');
  }

  return toListingDetailDto(updated, userId);
}

async function cancelListing(listingId, userId) {
  if (!UUID_REGEX.test(listingId)) {
    throw new NotFoundError('판매글을 찾을 수 없습니다.', 'LISTING_NOT_FOUND');
  }

  const canceled = await listingRepository.cancelListingWithLock({
    listingId,
    validateCancel: (listing) => {
      assertMutableOwnerListing(
        listing,
        userId,
        '자신의 판매글만 취소할 수 있습니다.',
        '취소할 수 없는 판매글입니다.',
      );
    },
  });

  if (!canceled) {
    throw new NotFoundError('판매글을 찾을 수 없습니다.', 'LISTING_NOT_FOUND');
  }

  return toListingDetailDto(canceled, userId);
}

module.exports = {
  listListings,
  getListingDetail,
  createListing,
  purchaseListing,
  updateListing,
  cancelListing,
};
