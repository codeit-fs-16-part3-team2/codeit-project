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

module.exports = { createListingSchema, listListingsQuerySchema };
