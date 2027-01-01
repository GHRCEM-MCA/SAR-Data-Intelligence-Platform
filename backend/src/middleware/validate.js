const ApiError = require('../utils/ApiError');

// validate(schema, 'body' | 'query' | 'params')
module.exports = (schema, source = 'body') => (req, _res, next) => {
  const result = schema.safeParse(req[source]);
  if (!result.success) {
    const details = result.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
    return next(new ApiError(400, `Validation failed: ${details.map((d) => `${d.field} ${d.message}`).join('; ')}`, details));
  }
  if (source === 'query') {
    // Express 5 makes req.query read-only; keep parsed values separately
    req.validatedQuery = result.data;
  } else {
    req[source] = result.data;
  }
  next();
};
