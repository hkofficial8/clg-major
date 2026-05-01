const express = require('express');
const { protect } = require('../middlewares/authMiddleware');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const gmailService = require('../services/gmailService');
const { gmailCallbackSchema } = require('../validators/gmailValidator');

const router = express.Router();

router.get('/connect', protect, async (req, res, next) => {
  try {
    const url = await gmailService.getConnectUrl(req.user.id, req.query.returnTo);
    return sendSuccess(res, 'Gmail OAuth URL generated', { url });
  } catch (err) {
    next(err);
  }
});

router.get('/callback', async (req, res, next) => {
  try {
    const parsed = gmailCallbackSchema.safeParse({
      code: req.query.code,
      state: req.query.state,
    });
    if (!parsed.success) {
      return sendError(res, 'Invalid callback query', 400, parsed.error.flatten().fieldErrors);
    }

    const payload = await gmailService.completeOauthCallback(parsed.data.code, parsed.data.state);
    const clientUrl = process.env.CLIENT_URL || 'http://localhost:3000';
    const returnTo = payload.returnTo || '/settings';
    return res.redirect(`${clientUrl}${returnTo}?gmail=connected`);
  } catch (err) {
    const clientUrl = process.env.CLIENT_URL || 'http://localhost:3000';
    const message = encodeURIComponent(err.message || 'Gmail connect failed');
    return res.redirect(`${clientUrl}/settings?gmail=error&reason=${message}`);
  }
});

router.get('/status', protect, async (req, res, next) => {
  try {
    const status = await gmailService.getGmailStatus(req.user.id);
    return sendSuccess(res, 'Gmail status retrieved', status);
  } catch (err) {
    next(err);
  }
});

router.post('/disconnect', protect, async (req, res, next) => {
  try {
    await gmailService.disconnectGmail(req.user.id);
    return sendSuccess(res, 'Gmail disconnected');
  } catch (err) {
    next(err);
  }
});

router.post('/sync-now', protect, async (req, res, next) => {
  try {
    const stats = await gmailService.syncUserEmails(req.user.id);
    return sendSuccess(res, 'Manual Gmail sync completed', stats);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
