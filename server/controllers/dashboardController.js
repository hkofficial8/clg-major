const { sendSuccess } = require('../utils/apiResponse');
const dashboardService = require('../services/dashboardService');

/**
 * GET /api/dashboard/recent-transactions
 *
 * Query: limit (optional, default 10, max 50)
 */
const getRecentTransactions = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const raw = parseInt(String(req.query.limit || ''), 10);
    const limit = Number.isFinite(raw) ? raw : undefined;

    const payload = await dashboardService.listRecentDashboardTransactions(userId, { limit });

    return sendSuccess(res, 'Dashboard recent transactions', payload);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getRecentTransactions,
};
