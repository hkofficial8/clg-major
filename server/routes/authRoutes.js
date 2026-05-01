// ─────────────────────────────────────────────────────────────
// Auth Routes (v2 — with rate limiting)
//
// PUBLIC routes have strict rate limiting (authLimiter).
// PROTECTED routes don't need auth rate limiting because
// they already require a valid Supabase JWT.
// ─────────────────────────────────────────────────────────────

const express = require('express');
const authController = require('../controllers/authController');
const { validate } = require('../middlewares/validateMiddleware');
const { protect } = require('../middlewares/authMiddleware');
const { authLimiter } = require('../middlewares/rateLimiter');
const {
  registerSchema,
  loginSchema,
  phoneOtpSchema,
  verifyOtpSchema,
  forgotPasswordSchema,
  updatePasswordSchema,
} = require('../validators/authValidator');

const router = express.Router();

// ═══════════════════════════════════════
// PUBLIC ROUTES (rate limited)
// ═══════════════════════════════════════

// ── Email + Password ──
router.post('/register', authLimiter, validate(registerSchema), authController.register);
router.post('/login', authLimiter, validate(loginSchema), authController.login);

// ── Phone OTP ──
router.post('/phone/send-otp', authLimiter, validate(phoneOtpSchema), authController.sendOtp);
router.post('/phone/verify-otp', authLimiter, validate(verifyOtpSchema), authController.verifyOtp);

// ── Google OAuth ──
router.get('/google', authController.googleLogin);
router.post('/google/callback', authController.googleCallback);

// ── Password Management ──
router.post('/forgot-password', authLimiter, validate(forgotPasswordSchema), authController.forgotPassword);

// ── Logout ──
router.post('/logout', authController.logout);

// ═══════════════════════════════════════
// PROTECTED ROUTES (token required)
// ═══════════════════════════════════════

router.get('/me', protect, authController.getMe);
router.get('/gmail-status', protect, authController.gmailStatus);
router.post('/update-password', protect, validate(updatePasswordSchema), authController.changePassword);

module.exports = router;
