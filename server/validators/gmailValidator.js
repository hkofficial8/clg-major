const { z } = require('zod');

const gmailCallbackSchema = z.object({
  code: z.string().min(1, 'Authorization code is required'),
  state: z.string().min(1, 'OAuth state is required'),
});

const gmailSyncSchema = z.object({
  run_now: z.boolean().optional(),
});

module.exports = { gmailCallbackSchema, gmailSyncSchema };
