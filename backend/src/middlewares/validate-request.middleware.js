function validateBody(schema) {
  return function validateRequestBody(req, res, next) {
    try {
      req.body = schema.parse(req.body || {});
      return next();
    } catch (error) {
      return next(error);
    }
  };
}

function validateQuery(schema) {
  return function validateRequestQuery(req, res, next) {
    try {
      req.validatedQuery = schema.parse(req.query || {});
      return next();
    } catch (error) {
      return next(error);
    }
  };
}

module.exports = { validateBody, validateQuery };
