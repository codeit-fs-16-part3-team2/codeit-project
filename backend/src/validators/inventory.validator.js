const { z } = require('zod');
const {
  DEFAULT_PAGE,
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
} = require('../constants/photo-card.constants');
const { optionalPositiveIntQuery } = require('./query.validator');

const listInventoryQuerySchema = z.object({
  page: optionalPositiveIntQuery(DEFAULT_PAGE),
  pageSize: optionalPositiveIntQuery(DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE),
});

module.exports = { listInventoryQuerySchema };
