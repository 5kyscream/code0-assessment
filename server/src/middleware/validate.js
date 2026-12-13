const AppError = require('../utils/AppError');

function formatZodIssues(issues) {
  return issues.map((issue) => ({
    field: issue.path.join('.') || 'body',
    message: issue.message,
  }));
}

function validateBody(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return next(
        new AppError('Validation failed', 400, formatZodIssues(result.error.issues))
      );
    }
    req.body = result.data;
    return next();
  };
}

function validateQuery(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      return next(
        new AppError('Invalid query parameters', 400, formatZodIssues(result.error.issues))
      );
    }
    // Express 5 defines req.query as a read-only getter, so attach parsed values separately.
    req.validatedQuery = result.data;
    return next();
  };
}

module.exports = { validateBody, validateQuery };
