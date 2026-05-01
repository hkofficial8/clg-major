const { sendSuccess, sendError } = require('../utils/apiResponse');
const { computeInsights } = require('../services/sightInsightService');
const { computeDashboard } = require('../services/sightDashboardService');

function assertOwnUser(req, userId) {
  return Boolean(userId && userId === req.user.id);
}

const getInsights = async (req, res, next) => {
  try {
    const { userId } = req.params;
    if (!assertOwnUser(req, userId)) return sendError(res, 'Forbidden', 403);

    const data = await computeInsights(userId);
    return sendSuccess(res, 'Sight insights', data);
  } catch (err) {
    next(err);
  }
};

const getDashboard = async (req, res, next) => {
  try {
    const { userId } = req.params;
    if (!assertOwnUser(req, userId)) return sendError(res, 'Forbidden', 403);

    const data = await computeDashboard(userId);
    return sendSuccess(res, 'Sight dashboard', data);
  } catch (err) {
    next(err);
  }
};

module.exports = { getInsights, getDashboard };
