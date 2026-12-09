const { z } = require('zod');
const {
  GRADES,
  GENRES,
  DEFAULT_PAGE,
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
} = require('../constants/photo-card.constants');
const { optionalPositiveIntQuery } = require('./query.validator');

const optionalBooleanQuery = z
  .enum(['true', 'false'])
  .transform((value) => value === 'true')
  .optional();

const listMySalesQuerySchema = z.object({
  q: z
    .string()
    .trim()
    .transform((value) => (value.length === 0 ? undefined : value))
    .optional(),
  grade: z.enum(GRADES).optional(),
  genre: z.enum(GENRES).optional(),
  method: z.enum(['SALE', 'EXCHANGE']).optional(),
  soldOut: optionalBooleanQuery,
  canceled: optionalBooleanQuery.transform((value) => value ?? false),
  page: optionalPositiveIntQuery(DEFAULT_PAGE),
  pageSize: optionalPositiveIntQuery(DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE),
});

module.exports = { listMySalesQuerySchema };
