const { z } = require('zod');

const transactionSchema = z.object({
  type: z.enum(['income', 'expense'], {
    required_error: 'Type is required (income or expense)',
  }),
  amount: z
    .number({ required_error: 'Amount is required' })
    .positive('Amount must be a positive number'),
  category: z.preprocess(
    (v) => (v == null || (typeof v === 'string' && v.trim() === '') ? 'Uncategorized' : v),
    z.string().min(1).max(50, 'Category must be at most 50 characters'),
  ),
  description: z.string().max(255).optional(),
  date: z.string().datetime({ message: 'Date must be a valid ISO 8601 string' }).optional(),
  tags: z.array(z.string().max(50)).max(20).optional(),
  notes: z.string().max(1000).optional(),
  receipt_url: z.string().url().max(2048).optional(),
  payee: z.string().max(100).optional(),
  account_id: z.string().uuid('Must be a valid UUID').optional().nullable(),
});

const transactionUpdateSchema = z.object({
  type: z.enum(['income', 'expense']).optional(),
  amount: z.number().positive().optional(),
  category: z.preprocess(
    (v) => {
      if (v === undefined) return undefined;
      if (v == null || String(v).trim() === '') return 'Uncategorized';
      return String(v).trim();
    },
    z.string().min(1).max(50).optional(),
  ),
  description: z.string().max(255).optional().nullable(),
  date: z.string().datetime().optional(),
  tags: z.array(z.string().max(50)).max(20).optional(),
  notes: z.string().max(1000).optional().nullable(),
  receipt_url: z.string().url().max(2048).optional().nullable(),
  is_bookmarked: z.boolean().optional(),
  is_hidden: z.boolean().optional(),
  group_id: z.string().uuid().optional().nullable(),
  payee: z.string().max(100).optional().nullable(),
});

const groupSchema = z.object({
  name: z
    .string({ required_error: 'Group name is required' })
    .min(1, 'Group name cannot be empty')
    .max(100, 'Group name must be at most 100 characters'),
});

const splitSchema = z.object({
  splits: z
    .array(
      z.object({
        amount: z.number().positive('Split amount must be positive'),
        category: z.string().max(50).optional(),
        payee: z.string().max(100).optional(),
      })
    )
    .min(2, 'At least 2 splits are required'),
});

const linkTransactionSchema = z.object({
  account_id: z.string().uuid('Must be a valid UUID'),
});

module.exports = {
  transactionSchema,
  transactionUpdateSchema,
  groupSchema,
  splitSchema,
  linkTransactionSchema,
};
