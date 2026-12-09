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

const listListingsQuerySchema = z
  .object({
    q: z
      .string()
      .trim()
      .transform((value) => (value.length === 0 ? undefined : value))
      .optional(),
    filterBy: z.enum(['grade', 'genre', 'description', 'soldOut']).optional(),
    filterValue: z.string().trim().optional(),
    sort: z.enum(['newest', 'oldest', 'priceAsc', 'priceDesc']).default('newest'),
    cursor: z.string().trim().min(1).optional(),
    limit: optionalPositiveIntQuery(DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE),
  })
  .superRefine((query, ctx) => {
    const hasFilterBy = query.filterBy !== undefined;
    const hasFilterValue = query.filterValue !== undefined;

    if (hasFilterBy !== hasFilterValue) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'filterBy와 filterValue는 함께 제공해야 합니다.',
        path: ['filterBy'],
      });
      return;
    }

    if (!hasFilterBy) {
      return;
    }

    switch (query.filterBy) {
      case 'grade':
        if (!GRADES.includes(query.filterValue)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: '유효하지 않은 카드 등급 필터 값입니다.',
            path: ['filterValue'],
          });
        }
        break;
      case 'genre':
        if (!GENRES.includes(query.filterValue)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: '유효하지 않은 카드 장르 필터 값입니다.',
            path: ['filterValue'],
          });
        }
        break;
      case 'description':
        if (query.filterValue.length === 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: '설명 검색어를 입력해 주세요.',
            path: ['filterValue'],
          });
        }
        break;
      case 'soldOut':
        if (query.filterValue !== 'true' && query.filterValue !== 'false') {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: '매진 여부 필터 값은 true 또는 false여야 합니다.',
            path: ['filterValue'],
          });
        }
        break;
    }
  });

module.exports = {
  createListingSchema,
  purchaseListingSchema,
  updateListingSchema,
  listListingsQuerySchema,
};
