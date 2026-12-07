const { z } = require('zod');
const {
  GRADES,
  GENRES,
  MIN_PRICE,
  MAX_PRICE,
  MAX_WANTED_DESCRIPTION_LENGTH,
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
} = require('../constants/photo-card.constants');
const { optionalPositiveIntQuery } = require('./query.validator');

const createListingSchema = z.object({
  inventoryId: z.string().trim().min(1),
  quantity: z.number().int().min(1),
  unitPrice: z.number().int().min(MIN_PRICE).max(MAX_PRICE),
  wantedGrade: z.enum(GRADES).nullable().optional(),
  wantedGenre: z.enum(GENRES).nullable().optional(),
  wantedDescription: z.string().max(MAX_WANTED_DESCRIPTION_LENGTH).nullable().optional(),
});

const purchaseListingSchema = z.object({
  quantity: z.number().int().min(1),
  expectedUnitPrice: z.number().int().min(MIN_PRICE).max(MAX_PRICE),
});

const updateListingSchema = z
  .object({
    unitPrice: z.number().int().min(MIN_PRICE).max(MAX_PRICE).optional(),
    wantedGrade: z.enum(GRADES).nullable().optional(),
    wantedGenre: z.enum(GENRES).nullable().optional(),
    wantedDescription: z.string().max(MAX_WANTED_DESCRIPTION_LENGTH).nullable().optional(),
  })
  .strict()
  .refine(
    (data) =>
      data.unitPrice !== undefined ||
      data.wantedGrade !== undefined ||
      data.wantedGenre !== undefined ||
      data.wantedDescription !== undefined,
    {
      message: '수정할 항목을 하나 이상 입력해 주세요.',
    },
  );

// ISS-BE-03(P0) 범위: 기본 조회(soldOut 필터, newest 정렬, 커서·limit)만 허용한다.
// 카드 이름 검색(q), grade·genre·description 필터, oldest·priceAsc·priceDesc 정렬은
// 후속 P1 이슈(ISS-BE-07)에서 listing.repository.js의 조회 조건과 함께 확장한다.
const listListingsQuerySchema = z
  .object({
    filterBy: z.enum(['soldOut']).optional(),
    filterValue: z.enum(['true', 'false']).optional(),
    sort: z.enum(['newest']).default('newest'),
    cursor: z.string().trim().min(1).optional(),
    limit: optionalPositiveIntQuery(DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE),
  })
  .refine(
    (query) => (query.filterBy === undefined) === (query.filterValue === undefined),
    {
      message: 'filterBy와 filterValue는 함께 제공해야 합니다.',
      path: ['filterBy'],
    },
  );

module.exports = {
  createListingSchema,
  purchaseListingSchema,
  updateListingSchema,
  listListingsQuerySchema,
};
