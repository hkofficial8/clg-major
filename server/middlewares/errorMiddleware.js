// ─────────────────────────────────────────────────────────────
// Global Error-Handling Middleware
//
// Express calls this when next(err) is invoked or an error is thrown.
// It normalises every error into the standard response shape.
// ─────────────────────────────────────────────────────────────

const logger = require('../utils/logger');

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, _next) => {
  // Log full error details (stack trace included via Winston config)
  logger.error(err.message, {
    stack: err.stack,
    path: req.originalUrl,
    method: req.method,
  });

  const statusCode = err.statusCode || 500;

  res.status(statusCode).json({
    success: false,
    message: err.message || 'Internal Server Error',
    error: process.env.NODE_ENV === 'production' ? null : err.stack,
  });
};

// Catch 404 — routes that don't match anything
const notFound = (req, res, next) => {
  const error = new Error(`Route not found: ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
};

module.exports = { errorHandler, notFound };
