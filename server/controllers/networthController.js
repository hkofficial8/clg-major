// ─────────────────────────────────────────────────────────────
// Net Worth Controller
//
//   GET /api/networth         → current net worth
//   GET /api/networth/history → time-series for charting
// ─────────────────────────────────────────────────────────────

const networthService = require('../services/networthService');
const { sendSuccess } = require('../utils/apiResponse');

const getNetWorth = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const result = await networthService.getCurrentNetWorth(userId);
    return sendSuccess(res, 'Current net worth', result);
  } catch (err) {
    next(err);
  }
};

const getNetWorthHistory = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { from, to } = req.query;
    const points = await networthService.getHistory(userId, from, to);

    // Format for chart: add month label
    const chartData = points.map((p) => {
      const d = new Date(p.date);
      const label = d.toLocaleString('en-US', { month: 'short', day: 'numeric' });
      return {
        date: p.date,
        label,
        value: p.value,
      };
    });

    return sendSuccess(res, 'Net worth history', { points: chartData });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getNetWorth,
  getNetWorthHistory,
};
