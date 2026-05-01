// ─────────────────────────────────────────────────────────────
// Rate Limiting Middleware
//
// Protects auth routes from brute-force attacks.
//
// Separate limiters for different route types:
//   - authLimiter   → strict limits for login/register/OTP
//   - generalLimiter → softer limits for general API usage
//
// In production, use a Redis store (express-rate-limit-redis)
// for multi-instance deployments. In-memory is fine for dev.
// ─────────────────────────────────────────────────────────────

const rateLimit = require('express-rate-limit');

/**
 * Strict rate limiter for authentication routes.
 *
 * 15 requests per 15-minute window per IP.
 * This prevents brute-forcing passwords and OTP codes.
 */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,    // 15 minutes
  max: 15,                      // max 15 requests per window
  standardHeaders: true,        // send RateLimit-* headers
  legacyHeaders: false,         // disable X-RateLimit-* headers

  // Custom error response matching our API format
  handler: (_req, res) => {
    res.status(429).json({
      success: false,
      message: 'Too many requests — please try again later',
      error: { retryAfter: '15 minutes' },
    });
  },

  // Skip rate limiting in test environments
  skip: () => process.env.NODE_ENV === 'test',
});

/**
 * Softer rate limiter for general API routes.
 *
 * 100 requests per 15-minute window per IP.
 */
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,

  handler: (_req, res) => {
    res.status(429).json({
      success: false,
      message: 'Too many requests — please slow down',
      error: { retryAfter: '15 minutes' },
    });
  },

  skip: () => process.env.NODE_ENV === 'test',
});

module.exports = { authLimiter, generalLimiter };
