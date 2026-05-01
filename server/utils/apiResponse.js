// ─────────────────────────────────────────────────────────────
// Standardised API Response helpers
//
// Every response from this API follows the shape:
// { success: boolean, message: string, data?: any, error?: any }
//
// This keeps things consistent for the frontend to consume.
// ─────────────────────────────────────────────────────────────

/**
 * Send a success response.
 * @param {import('express').Response} res
 * @param {string} message   - human-readable message
 * @param {any}    data      - payload (optional)
 * @param {number} statusCode - HTTP status (default 200)
 */
const sendSuccess = (res, message, data = null, statusCode = 200) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
};

/**
 * Send an error response.
 * @param {import('express').Response} res
 * @param {string} message    - human-readable error message
 * @param {number} statusCode - HTTP status (default 500)
 * @param {any}    error      - additional error info (optional)
 */
const sendError = (res, message, statusCode = 500, error = null) => {
  return res.status(statusCode).json({
    success: false,
    message,
    error,
  });
};

module.exports = { sendSuccess, sendError };
