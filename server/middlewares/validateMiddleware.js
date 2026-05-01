// ─────────────────────────────────────────────────────────────
// Zod Validation Middleware Factory
//
// Creates an Express middleware that validates `req.body`
// against the provided Zod schema.
//
// Usage:
//   const { validate } = require('../middlewares/validateMiddleware');
//   const { registerSchema } = require('../validators/authValidator');
//   router.post('/register', validate(registerSchema), controller.register);
// ─────────────────────────────────────────────────────────────

const { sendError } = require('../utils/apiResponse');

/**
 * Returns middleware that validates req.body against a Zod schema.
 * @param {import('zod').ZodSchema} schema
 */
const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);

  if (!result.success) {
    const flat = result.error.flatten();
    const fieldLines = Object.entries(flat.fieldErrors).flatMap(([key, msgs]) =>
      (msgs || []).filter(Boolean).map((m) => `${key}: ${m}`),
    );
    const pieces = [...(flat.formErrors || []).filter(Boolean), ...fieldLines];
    const summary = pieces.length ? pieces.join('; ') : 'Validation failed';
    return sendError(res, summary, 400, {
      formErrors: flat.formErrors,
      fieldErrors: flat.fieldErrors,
    });
  }

  // Replace body with the parsed & coerced data
  req.body = result.data;
  next();
};

module.exports = { validate };
