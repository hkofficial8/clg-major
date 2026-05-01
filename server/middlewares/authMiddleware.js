// ─────────────────────────────────────────────────────────────
// Supabase Auth Middleware (v2)
//
// How it works:
//   1. Extract "Authorization: Bearer <token>" header
//   2. Validate token with supabase.auth.getUser(token)
//   3. Attach verified user to req.user
//   4. Ensure user exists in public.users (auto-sync)
//
// SECURITY:
//   - user_id is ALWAYS extracted from the verified JWT
//   - client-supplied user_id in body/params is NEVER trusted
//   - empty/malformed tokens are rejected before hitting Supabase
//
// v2 IMPROVEMENTS:
//   ✅ Auto-sync user to public.users on every request
//   ✅ Token format validation before calling Supabase
//   ✅ Detailed error messages for debugging (dev only)
//   ✅ Sanitized error messages in production
// ─────────────────────────────────────────────────────────────

const { supabase } = require('../config/db');
const { ensureUserInPublicTable } = require('../services/authService');
const { sendError } = require('../utils/apiResponse');
const logger = require('../utils/logger');

/**
 * Express middleware that protects routes behind Supabase Auth.
 *
 * After this middleware runs:
 *   - req.user.id    = Supabase user UUID (same as public.users.id)
 *   - req.user.email = user's email (may be null for phone-only)
 *   - req.user.phone = user's phone (may be null for email-only)
 *   - req.user.provider = auth provider ('email'|'phone'|'google')
 */
const protect = async (req, res, next) => {
  try {
    // ── 1. Extract the token ──
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return sendError(res, 'Access denied — no token provided', 401);
    }

    const token = authHeader.split(' ')[1];

    // ── 2. Quick validation: reject obviously bad tokens ──
    // Supabase JWTs are always 3-part base64 strings
    if (!token || token.length < 20 || token.split('.').length !== 3) {
      return sendError(res, 'Malformed token', 401);
    }

    // ── 3. Verify with Supabase Auth ──
    const { data, error } = await supabase.auth.getUser(token);

    if (error || !data?.user) {
      // Log the real error server-side, send generic message to client
      logger.warn('Token verification failed', {
        error: error?.message || 'No user returned',
        ip: req.ip,
      });
      return sendError(res, 'Invalid or expired token', 401);
    }

    const authUser = data.user;

    // ── 4. Attach verified user info to request ──
    req.user = {
      id: authUser.id,
      email: authUser.email || null,
      phone: authUser.phone || null,
      provider: authUser.app_metadata?.provider || 'email',
    };

    // ── 5. Auto-sync: ensure user exists in public.users ──
    // This is a no-op for existing users (UPSERT with onConflict).
    // It catches edge cases where a user exists in auth.users
    // but was somehow missed in public.users.
    await ensureUserInPublicTable(authUser, req.user.provider);

    next();
  } catch (err) {
    logger.error('Auth middleware unexpected error', { error: err.message });
    return sendError(res, 'Authentication failed', 401);
  }
};

module.exports = { protect };
