const { z } = require('zod');
const {
  GRADES,
  GENRES,
  DEFAULT_PAGE,
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
} = require('../constants/photo-card.constants');
const { optionalPositiveIntQuery } = require('./query.validator');

const listInventoryQuerySchema = z.object({
  q: z
    .string()
    .trim()
    .transform((value) => (value.length === 0 ? undefined : value))
    .optional(),
  grade: z.enum(GRADES).optional(),
  genre: z.enum(GENRES).optional(),
  sort: z.enum(['newest', 'oldest']).default('newest'),
  page: optionalPositiveIntQuery(DEFAULT_PAGE),
  pageSize: optionalPositiveIntQuery(DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE),
});

module.exports = { listInventoryQuerySchema };
