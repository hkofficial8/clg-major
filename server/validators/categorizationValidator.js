const { z } = require('zod');

const timeframeQuerySchema = z.enum(['currentMonth', 'allTime']).optional().default('currentMonth');

const budgetBodySchema = z.object({
  category_name: z.string().min(1, 'category_name is required').max(80),
  monthly_limit: z.coerce.number().min(0, 'monthly_limit must be >= 0'),
});

module.exports = {
  timeframeQuerySchema,
  budgetBodySchema,
};
