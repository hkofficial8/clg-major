// ─────────────────────────────────────────────────────────────
// Gmail Routes  (demo / placeholder)
//
//   GET  /api/emails/recent   — Fetch mock recent emails
// ─────────────────────────────────────────────────────────────

const express = require('express');
const { protect } = require('../middlewares/authMiddleware');
const gmailService = require('../services/gmailService');
const { sendSuccess } = require('../utils/apiResponse');

const router = express.Router();

router.get('/recent', protect, async (req, res, next) => {
  try {
    const stats = await gmailService.syncUserEmails(req.user.id);
    return sendSuccess(res, 'Email sync completed via legacy route', { stats });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
