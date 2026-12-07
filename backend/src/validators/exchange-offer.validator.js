const { z } = require('zod');

const createExchangeOfferSchema = z
  .object({
    offeredInventoryId: z.string().trim().min(1),
  })
  .strict();

module.exports = {
  createExchangeOfferSchema,
};
