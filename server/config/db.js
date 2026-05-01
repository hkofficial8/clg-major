// ─────────────────────────────────────────────────────────────
// Supabase Client Setup
//
// We export TWO clients:
//
//   1. supabase       – uses the ANON key, respects RLS.
//                       Used for auth operations (signUp, signIn, getUser).
//
//   2. supabaseAdmin  – uses the SERVICE_ROLE key, BYPASSES RLS.
//                       Used for server-side tasks like inserting into
//                       the public.users table after signup.
//
// ⚠️  Never expose the service-role key to the frontend.
// ─────────────────────────────────────────────────────────────

const { createClient } = require('@supabase/supabase-js');
const logger = require('../utils/logger');

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

// ── Validate required env vars ──
if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  logger.error('Missing SUPABASE_URL or SUPABASE_ANON_KEY in environment');
  process.exit(1);
}

if (!SUPABASE_SERVICE_ROLE_KEY) {
  logger.warn('SUPABASE_SERVICE_ROLE_KEY missing — admin operations will fail');
}

// ── Public client (honours RLS, used for auth) ──
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ── Admin client (bypasses RLS, used for user management) ──
const supabaseAdmin = SUPABASE_SERVICE_ROLE_KEY
  ? createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)
  : null;

logger.info('Supabase clients initialised');

module.exports = { supabase, supabaseAdmin };
