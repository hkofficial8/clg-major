const { sendSuccess, sendError } = require('../utils/apiResponse');
const analyticsService = require('../services/analyticsService');

const getCategorySummary = async (req, res, next) => {
  try {
    const data = await analyticsService.getCategorySummary(req.user.id);
    return sendSuccess(res, 'Category summary', data);
  } catch (err) {
    next(err);
  }
};

const getCategoryChart = async (req, res, next) => {
  try {
    const data = await analyticsService.getCategoryChart(req.user.id);
    return sendSuccess(res, 'Category chart', data);
  } catch (err) {
    next(err);
  }
};

const getMonthlyComparison = async (req, res, next) => {
  try {
    const data = await analyticsService.getMonthlyComparison(req.user.id);
    return sendSuccess(res, 'Monthly comparison', data);
  } catch (err) {
    next(err);
  }
};

const getTagInsights = async (req, res, next) => {
  try {
    const data = await analyticsService.getTagInsights(req.user.id);
    return sendSuccess(res, 'Tag insights', data);
  } catch (err) {
    next(err);
  }
};

const getAiInsights = async (req, res, next) => {
  try {
    const data = await analyticsService.getAiInsights(req.user.id);
    return sendSuccess(res, 'Insights', data);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/analytics/spending/:userId
 * Tag-based spending for the Categorization page. userId must match the authenticated user.
 */
const getSpendingAnalytics = async (req, res, next) => {
  try {
    const { userId } = req.params;
    if (!userId || userId !== req.user.id) {
      return sendError(res, 'Forbidden', 403);
    }
    const data = await analyticsService.getSpendingForUser(userId);
    return sendSuccess(res, 'Spending by tags', data);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getCategorySummary,
  getCategoryChart,
  getMonthlyComparison,
  getTagInsights,
  getAiInsights,
  getSpendingAnalytics,
};
