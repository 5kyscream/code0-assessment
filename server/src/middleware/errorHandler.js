const AppError = require('../utils/AppError');

function errorHandler(err, _req, res, _next) {
  // Operational errors explicitly thrown by controllers/middleware
  if (err instanceof AppError) {
    const payload = { message: err.message };
    if (err.errors && err.errors.length > 0) {
      payload.errors = err.errors;
    }
    return res.status(err.statusCode).json(payload);
  }

  // Malformed JSON request body
  if (err.type === 'entity.parse.failed' || (err instanceof SyntaxError && err.status === 400)) {
    return res.status(400).json({ message: 'Invalid JSON payload in request body' });
  }

  // Invalid MongoDB ObjectId cast
  if (err.name === 'CastError') {
    return res.status(400).json({ message: `Invalid value for ${err.path || 'resource ID'}` });
  }

  // Mongoose schema validation error
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map((item) => ({
      field: item.path,
      message: item.message,
    }));
    return res.status(400).json({ message: 'Validation failed', errors });
  }

  // MongoDB duplicate key constraint (e.g., duplicate email)
  if (err.code === 11000) {
    const duplicateField = Object.keys(err.keyPattern || {})[0] || 'field';
    return res.status(409).json({
      message: `A record with this ${duplicateField} already exists`,
    });
  }

  if (process.env.NODE_ENV !== 'test') {
    console.error('Unhandled error:', err);
  }

  return res.status(500).json({
    message: 'Internal server error',
  });
}

module.exports = errorHandler;
