// ─────────────────────────────────────────────────────────────
// Zod Schemas — Auth Validation
// ─────────────────────────────────────────────────────────────

const { z } = require('zod');

// ── Register (email + password) ──
const registerSchema = z.object({
  name: z
    .string({ required_error: 'Name is required' })
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name must be at most 100 characters'),

  email: z
    .string({ required_error: 'Email is required' })
    .email('Please provide a valid email address'),

  password: z
    .string({ required_error: 'Password is required' })
    .min(6, 'Password must be at least 6 characters')
    .max(128, 'Password must be at most 128 characters'),
});

// ── Login (email + password) ──
const loginSchema = z.object({
  email: z
    .string({ required_error: 'Email is required' })
    .email('Please provide a valid email address'),

  password: z
    .string({ required_error: 'Password is required' })
    .min(1, 'Password is required'),
});

// ── Phone OTP — send ──
const phoneOtpSchema = z.object({
  phone: z
    .string({ required_error: 'Phone number is required' })
    .regex(/^\+\d{10,15}$/, 'Phone must be in E.164 format (e.g. +919876543210)'),
});

// ── Phone OTP — verify ──
const verifyOtpSchema = z.object({
  phone: z
    .string({ required_error: 'Phone number is required' })
    .regex(/^\+\d{10,15}$/, 'Phone must be in E.164 format'),

  otp: z
    .string({ required_error: 'OTP is required' })
    .length(6, 'OTP must be exactly 6 digits'),
});

// ── Forgot password ──
const forgotPasswordSchema = z.object({
  email: z
    .string({ required_error: 'Email is required' })
    .email('Please provide a valid email address'),
});

// ── Update password ──
const updatePasswordSchema = z.object({
  newPassword: z
    .string({ required_error: 'New password is required' })
    .min(6, 'Password must be at least 6 characters')
    .max(128, 'Password must be at most 128 characters'),
});

module.exports = {
  registerSchema,
  loginSchema,
  phoneOtpSchema,
  verifyOtpSchema,
  forgotPasswordSchema,
  updatePasswordSchema,
};
