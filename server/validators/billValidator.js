const { z } = require('zod');

const billSchema = z
  .object({
    name: z
      .string({ required_error: 'Bill name is required' })
      .min(1, 'Bill name cannot be empty')
      .max(100, 'Bill name must be at most 100 characters'),
    merchant_name: z.string().max(100).optional(),
    tag: z.string().max(50).optional(),
    linked_transaction_id: z.string().uuid().optional().nullable(),
    account_id: z.string().uuid('Must be a valid UUID').optional().nullable(),
    amount_type: z.enum(['fixed', 'variable'], {
      required_error: 'Amount type is required (fixed or variable)',
    }),
    amount: z.number().positive().optional().nullable(),
    frequency: z.enum(['monthly', 'weekly', 'yearly'], {
      required_error: 'Frequency is required (monthly, weekly, or yearly)',
    }),
    due_date: z.string().min(1, 'Due date is required'),
    reminder_days_before: z.number().int().min(0).max(30).optional(),
    auto_detect: z.boolean().optional(),
    icon: z.string().max(10).optional(),
    status: z.enum(['active', 'paused', 'stopped']).optional(),
  })
  .superRefine((data, ctx) => {
    const hasLinked = !!data.linked_transaction_id;
    const hasAccount = !!data.account_id;
    if (hasLinked === hasAccount) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Provide exactly one of: linked_transaction_id (from ledger) or account_id (manual bill).',
        path: ['linked_transaction_id'],
      });
    }
  });

const billUpdateSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  merchant_name: z.string().max(100).optional().nullable(),
  tag: z.string().max(50).optional().nullable(),
  linked_transaction_id: z.string().uuid().optional().nullable(),
  account_id: z.string().uuid().optional().nullable(),
  amount_type: z.enum(['fixed', 'variable']).optional(),
  amount: z.number().positive().optional().nullable(),
  frequency: z.enum(['monthly', 'weekly', 'yearly']).optional(),
  due_date: z.string().optional(),
  reminder_days_before: z.number().int().min(0).max(30).optional(),
  auto_detect: z.boolean().optional(),
  icon: z.string().max(10).optional().nullable(),
  status: z.enum(['active', 'paused', 'stopped']).optional(),
});

const billPaySchema = z.object({
  transaction_id: z.string().uuid().optional(),
  amount: z.number().positive().optional(),
  date: z.string().optional(),
});

const billStatusSchema = z.object({
  status: z.enum(['active', 'paused', 'stopped'], {
    required_error: 'status is required (active, paused, or stopped)',
  }),
});

module.exports = { billSchema, billUpdateSchema, billPaySchema, billStatusSchema };
