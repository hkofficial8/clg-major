// ─────────────────────────────────────────────────────────────
// Auth Controller (v2 — enhanced /me, Gmail logic, rate limiting)
//
// Every auth operation delegates to authService.js.
// This controller is THIN — it only handles:
//   - Request parsing
//   - Calling the service
//   - Formatting the response
//
// SECURITY:
//   - Never sends password hashes or internal IDs in responses
//   - Generic error messages on login failure (prevents enumeration)
//   - user_id always comes from req.user (set by middleware)
// ─────────────────────────────────────────────────────────────

const authService = require('../services/authService');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const { isAdminUser } = require('../utils/adminUser');
const logger = require('../utils/logger');

// ════════════════════════════════════════
// POST /api/auth/register
// ════════════════════════════════════════
const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    const { data, error } = await authService.signUpWithEmail(
      email,
      password,
      name
    );

    if (error) {
      logger.warn(`Registration failed: ${error.message}`);
      return sendError(res, error.message, 400);
    }

    logger.info(`New user registered: ${email}`);

    return sendSuccess(
      res,
      'Registration successful. Check your email for verification.',
      {
        user: {
          id: data.user.id,
          email: data.user.email,
          is_admin: isAdminUser({ email: data.user.email }),
        },
        session: data.session
          ? {
              access_token: data.session.access_token,
              refresh_token: data.session.refresh_token,
              expires_at: data.session.expires_at,
            }
          : null,
      },
      201
    );
  } catch (err) {
    next(err);
  }
};

// ════════════════════════════════════════
// POST /api/auth/login
// ════════════════════════════════════════
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const { data, error } = await authService.signInWithEmail(email, password);

    if (error) {
      // SECURITY: Generic message — don't reveal if email exists
      logger.warn(`Login failed for ${email}: ${error.message}`);
      return sendError(res, 'Invalid email or password', 401);
    }

    logger.info(`User logged in: ${email}`);

    return sendSuccess(res, 'Login successful', {
      user: {
        id: data.user.id,
        email: data.user.email,
        provider: data.user.app_metadata?.provider,
        is_admin: isAdminUser({ email: data.user.email }),
      },
      session: {
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
        expires_at: data.session.expires_at,
      },
    });
  } catch (err) {
    next(err);
  }
};

// ════════════════════════════════════════
// POST /api/auth/phone/send-otp
// ════════════════════════════════════════
const sendOtp = async (req, res, next) => {
  try {
    const { phone } = req.body;

    const { error } = await authService.sendPhoneOtp(phone);

    if (error) {
      return sendError(res, error.message, 400);
    }

    logger.info(`OTP sent to ${phone}`);
    return sendSuccess(res, 'OTP sent successfully');
  } catch (err) {
    next(err);
  }
};

// ════════════════════════════════════════
// POST /api/auth/phone/verify-otp
// ════════════════════════════════════════
const verifyOtp = async (req, res, next) => {
  try {
    const { phone, otp } = req.body;

    const { data, error } = await authService.verifyPhoneOtp(phone, otp);

    if (error) {
      return sendError(res, 'Invalid or expired OTP', 401);
    }

    logger.info(`Phone verified: ${phone}`);

    return sendSuccess(res, 'Phone verified successfully', {
      user: {
        id: data.user.id,
        phone: data.user.phone,
      },
      session: {
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
        expires_at: data.session.expires_at,
      },
    });
  } catch (err) {
    next(err);
  }
};

// ════════════════════════════════════════
// GET /api/auth/google
// ════════════════════════════════════════
const googleLogin = async (req, res, next) => {
  try {
    const { data, error } = await authService.getGoogleOAuthUrl();

    if (error) {
      return sendError(res, error.message, 400);
    }

    return sendSuccess(res, 'Redirect to this URL to login with Google', {
      url: data.url,
    });
  } catch (err) {
    next(err);
  }
};

// ════════════════════════════════════════
// POST /api/auth/google/callback
// ════════════════════════════════════════
const googleCallback = async (req, res, next) => {
  try {
    const { code } = req.body;

    if (!code) {
      return sendError(res, 'Authorization code is required', 400);
    }

    const { data, error } = await authService.handleOAuthCallback(code);

    if (error) {
      return sendError(res, error.message, 400);
    }

    logger.info(`Google OAuth login: ${data.user.email}`);

    return sendSuccess(res, 'Google login successful', {
      user: {
        id: data.user.id,
        email: data.user.email,
        provider: 'google',
        is_admin: isAdminUser({ email: data.user.email }),
      },
      session: {
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
        expires_at: data.session.expires_at,
      },
      gmail_connected: true,
    });
  } catch (err) {
    next(err);
  }
};

// ════════════════════════════════════════
// GET /api/auth/me  (protected)
//
// ENHANCED: Returns user profile + financial summary
//   - id, email, phone, name, provider, gmail_connected
//   - total_transactions, total_income, total_expense, balance
// ════════════════════════════════════════
const getMe = async (req, res, next) => {
  try {
    const { data, error } = await authService.getUserProfile(req.user.id);

    if (error) {
      return sendError(res, error.message || 'User not found', 404);
    }

    return sendSuccess(res, 'User profile retrieved', { user: data });
  } catch (err) {
    next(err);
  }
};

// ════════════════════════════════════════
// GET /api/auth/gmail-status  (protected)
// ════════════════════════════════════════
const gmailStatus = async (req, res, next) => {
  try {
    const status = await authService.getGmailStatus(req.user.id);
    return sendSuccess(res, 'Gmail connection status', status);
  } catch (err) {
    next(err);
  }
};

// ════════════════════════════════════════
// POST /api/auth/forgot-password
// ════════════════════════════════════════
const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    const redirectTo =
      req.body.redirectTo || `${process.env.CLIENT_URL}/reset-password`;

    // Always return success to prevent email enumeration attacks
    await authService.resetPassword(email, redirectTo);
    return sendSuccess(res, 'If that email exists, a reset link has been sent');
  } catch (err) {
    next(err);
  }
};

// ════════════════════════════════════════
// POST /api/auth/update-password  (protected)
// ════════════════════════════════════════
const changePassword = async (req, res, next) => {
  try {
    const { newPassword } = req.body;
    const token = req.headers.authorization.split(' ')[1];

    const { error } = await authService.updatePassword(token, newPassword);

    if (error) {
      return sendError(res, error.message, 400);
    }

    logger.info(`Password updated for user ${req.user.id}`);
    return sendSuccess(res, 'Password updated successfully');
  } catch (err) {
    next(err);
  }
};

// ════════════════════════════════════════
// POST /api/auth/logout
// ════════════════════════════════════════
const logout = async (req, res, next) => {
  try {
    await authService.signOut();
    return sendSuccess(res, 'Logged out successfully');
  } catch (err) {
    next(err);
  }
};

module.exports = {
  register,
  login,
  sendOtp,
  verifyOtp,
  googleLogin,
  googleCallback,
  getMe,
  gmailStatus,
  forgotPassword,
  changePassword,
  logout,
};
