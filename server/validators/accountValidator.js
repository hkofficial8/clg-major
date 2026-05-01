const { z } = require('zod');

const accountCreateSchema = z.object({
  bank_name: z
    .string({ required_error: 'Bank name is required' })
    .min(1, 'Bank name cannot be empty')
    .max(100, 'Bank name must be at most 100 characters'),
  account_type: z.enum(
    ['savings', 'salary', 'current', 'wallet', 'credit_card', 'fd', 'ppf', 'other'],
    { required_error: 'Account type is required' }
  ),
  nickname: z.string().max(100).optional().nullable(),
  last_four: z
    .string()
    .length(4, 'Last four digits must be exactly 4 characters')
    .regex(/^\d{4}$/, 'Last four must be digits only')
    .optional()
    .nullable(),
  initial_balance: z
    .number({ required_error: 'Initial balance is required' })
    .min(0, 'Balance cannot be negative'),
});

const accountUpdateSchema = z.object({
  bank_name: z.string().min(1).max(100).optional(),
  account_type: z
    .enum(['savings', 'salary', 'current', 'wallet', 'credit_card', 'fd', 'ppf', 'other'])
    .optional(),
  nickname: z.string().max(100).optional().nullable(),
  last_four: z
    .string()
    .length(4)
    .regex(/^\d{4}$/)
    .optional()
    .nullable(),
  /** Dashboard “Adjust balance” — absolute new balance (non-negative). */
  current_balance: z.coerce.number().min(0, 'Balance cannot be negative').optional(),
});

module.exports = { accountCreateSchema, accountUpdateSchema };
