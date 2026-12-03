const { z } = require('zod');

function optionalPositiveIntQuery(defaultValue, max) {
  return z
    .union([z.undefined(), z.string().regex(/^\d+$/)])
    .transform((value) => (value === undefined ? defaultValue : Number(value)))
    .refine(
      (num) => Number.isSafeInteger(num) && num >= 1 && (max === undefined || num <= max),
    );
}

module.exports = { optionalPositiveIntQuery };
