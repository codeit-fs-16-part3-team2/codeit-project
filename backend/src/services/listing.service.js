const listingRepository = require('../repositories/listing.repository');
const { UUID_REGEX } = require('../constants/photo-card.constants');
const {
  toListingSummaryDto,
  toListingDetailDto,
} = require('../utils/photo-card.mapper');
const {
  BadRequestError,
  NotFoundError,
  ConflictError,
} = require('../errors/app-error');

function encodeListingCursor(listing) {
  const payload = JSON.stringify({
    createdAt: listing.createdAt.toISOString(),
    id: listing.id,
  });
  return Buffer.from(payload, 'utf8').toString('base64url');
}

function decodeListingCursor(cursor) {
  try {
    const raw = Buffer.from(cursor, 'base64url').toString('utf8');
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      typeof parsed.createdAt !== 'string' ||
      typeof parsed.id !== 'string' ||
      !UUID_REGEX.test(parsed.id)
    ) {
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
  let decodedCursor = null;
  if (query.cursor !== undefined) {
    decodedCursor = decodeListingCursor(query.cursor);
    if (!decodedCursor) {
      throw new BadRequestError('유효하지 않은 커서입니다.', 'VALIDATION_ERROR');
    }
  }

  let soldOut;
  if (query.filterBy === 'soldOut') {
    soldOut = query.filterValue === 'true';
  }

  const rows = await listingRepository.findListings({
    soldOut,
    cursor: decodedCursor,
    limit: query.limit,
  });

  const hasMore = rows.length > query.limit;
  const pageRows = hasMore ? rows.slice(0, query.limit) : rows;
  const nextCursor = hasMore
    ? encodeListingCursor(pageRows[pageRows.length - 1])
    : null;

  return {
    items: pageRows.map(toListingSummaryDto),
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

module.exports = {
  listListings,
  getListingDetail,
  createListing,
};
