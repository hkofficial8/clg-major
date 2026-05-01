const { ZodError } = require('zod');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const { timeframeQuerySchema, budgetBodySchema } = require('../validators/categorizationValidator');
const categorizationService = require('../services/categorizationService');

function assertOwnUser(req, userId) {
  if (!userId || userId !== req.user.id) {
    return false;
  }
  return true;
}

const getSummary = async (req, res, next) => {
  try {
    const { userId } = req.params;
    if (!assertOwnUser(req, userId)) return sendError(res, 'Forbidden', 403);

    const parsed = timeframeQuerySchema.safeParse(req.query.timeframe);
    const timeframe = parsed.success ? parsed.data : 'currentMonth';

    const data = await categorizationService.getSummary(userId, timeframe);
    return sendSuccess(res, 'Categorization summary', data);
  } catch (err) {
    next(err);
  }
};

const getTransactionsByCategory = async (req, res, next) => {
  try {
    const { userId, category } = req.params;
    if (!assertOwnUser(req, userId)) return sendError(res, 'Forbidden', 403);

    const parsed = timeframeQuerySchema.safeParse(req.query.timeframe);
    const timeframe = parsed.success ? parsed.data : 'currentMonth';

    const categoryName = decodeURIComponent(category || '');
    const data = await categorizationService.getTransactionsByCategory(userId, categoryName, timeframe);
    return sendSuccess(res, 'Category transactions', data);
  } catch (err) {
    next(err);
  }
};

const postBudget = async (req, res, next) => {
  try {
    const { userId } = req.params;
    if (!assertOwnUser(req, userId)) return sendError(res, 'Forbidden', 403);

    const body = budgetBodySchema.parse(req.body);
    const row = await categorizationService.upsertBudget(userId, body.category_name, body.monthly_limit);
    return sendSuccess(res, 'Budget saved', { budget: row });
  } catch (err) {
    if (err instanceof ZodError) {
      return sendError(res, err.issues?.[0]?.message || 'Invalid body', 400, err.issues);
    }
    next(err);
  }
};

module.exports = {
  getSummary,
  getTransactionsByCategory,
  postBudget,
};
