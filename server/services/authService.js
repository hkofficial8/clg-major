// ─────────────────────────────────────────────────────────────
// Auth Service — Supabase Auth Helper Functions (v2)
//
// All authentication logic lives here.
// Controllers call these functions — they never touch Supabase
// Auth directly. This keeps controllers thin and testable.
//
// v2 IMPROVEMENTS:
//   ✅ Robust user sync with UPSERT (handles race conditions)
//   ✅ Better error handling with typed errors
//   ✅ Gmail connection status management
//   ✅ User profile update support
//   ✅ No sensitive data leaks in responses
// ─────────────────────────────────────────────────────────────

const { supabase, supabaseAdmin } = require('../config/db');
const { google } = require('googleapis');
const { encryptText } = require('../utils/crypto');
const { isAdminUser } = require('../utils/adminUser');
const logger = require('../utils/logger');

// ═══════════════════════════════════════
// USER SYNC — ensure user exists in public.users table
// ═══════════════════════════════════════

/**
 * Ensures the authenticated user has a row in public.users.
 *
 * Uses UPSERT instead of SELECT + INSERT to handle race conditions
 * (e.g. two requests arriving at the same time for a new user).
 *
 * This function runs on EVERY login/signup. For existing users
 * it's a no-op (onConflict: 'id' → do nothing). For new users
 * it creates the row.
 *
 * @param {object} authUser — user object from Supabase Auth
 * @param {string} provider — 'email' | 'phone' | 'google'
 * @returns {object|null} — the public.users row, or null on failure
 */
const ensureUserInPublicTable = async (authUser, provider = 'email') => {
  if (!supabaseAdmin) {
    logger.error('supabaseAdmin not available — cannot sync user to public.users');
    return null;
  }

  try {
    const upsertPayload = {
      id: authUser.id,
      email: authUser.email || null,
      phone: authUser.phone || null,
      name:
        authUser.user_metadata?.full_name ||
        authUser.user_metadata?.name ||
        null,
      auth_provider: provider,
      updated_at: new Date().toISOString(),
    };

    // Only force gmail_connected=true for Google auth.
    // For non-Google logins, keep existing DB value (or table default on first insert).
    if (provider === 'google') {
      upsertPayload.gmail_connected = true;
    }

    // ── UPSERT: insert if not exists, otherwise return existing ──
    const { data, error } = await supabaseAdmin
      .from('users')
      .upsert(upsertPayload, {
        onConflict: 'id',
        ignoreDuplicates: false,
      })
      .select('id, email, phone, name, auth_provider, gmail_connected')
      .single();

    if (error) {
      logger.error('User sync failed', {
        userId: authUser.id,
        error: error.message,
      });
      return null;
    }

    logger.info(`User synced to public.users: ${data.id} (${provider})`);
    return data;
  } catch (err) {
    logger.error('Unexpected error in ensureUserInPublicTable', {
      error: err.message,
    });
    return null;
  }
};

// ═══════════════════════════════════════
// EMAIL + PASSWORD
// ═══════════════════════════════════════

/**
 * Register a new user with email + password.
 * Supabase handles password hashing internally (bcrypt).
 *
 * Flow:
 *   1. supabase.auth.signUp() → creates entry in auth.users
 *   2. ensureUserInPublicTable() → creates entry in public.users
 *   3. Returns session (or null if email confirmation is required)
 */
const signUpWithEmail = async (email, password, name) => {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: name },
    },
  });

  if (error) return { error };

  // Sync to public.users table
  if (data.user) {
    await ensureUserInPublicTable(data.user, 'email');
  }

  return { data };
};

/**
 * Login with email + password.
 * Returns session with access_token (JWT managed by Supabase).
 *
 * IMPORTANT: signInWithPassword returns a descriptive error message.
 * We intentionally mask it with a generic "Invalid email or password"
 * in the controller to avoid leaking whether an email exists.
 */
const signInWithEmail = async (email, password) => {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) return { error };

  // Sync user on every login (handles edge cases like
  // user exists in auth.users but not in public.users)
  if (data.user) {
    await ensureUserInPublicTable(data.user, 'email');
  }

  return { data };
};

// ═══════════════════════════════════════
// PHONE OTP
// ═══════════════════════════════════════

/**
 * Send an OTP to the user's phone number.
 * Supabase sends the SMS automatically via configured provider.
 *
 * NOTE: Phone auth must be enabled in Supabase Dashboard →
 *       Authentication → Providers → Phone.
 */
const sendPhoneOtp = async (phone) => {
  const { data, error } = await supabase.auth.signInWithOtp({ phone });
  return { data, error };
};

/**
 * Verify the OTP that was sent to the phone.
 * On success, Supabase creates the user (if new) and returns a session.
 */
const verifyPhoneOtp = async (phone, otp) => {
  const { data, error } = await supabase.auth.verifyOtp({
    phone,
    token: otp,
    type: 'sms',
  });

  if (error) return { error };

  if (data.user) {
    await ensureUserInPublicTable(data.user, 'phone');
  }

  return { data };
};

// ═══════════════════════════════════════
// GOOGLE OAUTH
// ═══════════════════════════════════════

/**
 * Get the Google OAuth redirect URL.
 *
 * The frontend should redirect the user to this URL.
 * After Google login, the user is redirected back to `redirectTo`.
 *
 * Google OAuth is configured entirely in Supabase Dashboard:
 *   Authentication → Providers → Google
 *   (client ID, secret, redirect URI)
 */
const getGoogleOAuthUrl = async () => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return { error: { message: 'Missing GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET' } };
  }

  const callback =
    process.env.GOOGLE_AUTH_REDIRECT_URI ||
    `${process.env.CLIENT_URL}/auth/callback`;
  const oauth2Client = new google.auth.OAuth2(clientId, clientSecret, callback);
  const url = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    prompt: 'consent',
    scope: [
      'openid',
      'email',
      'profile',
      'https://www.googleapis.com/auth/gmail.readonly',
    ],
    include_granted_scopes: true,
  });
  return { data: { url }, error: null };
};

/**
 * Exchange the OAuth authorization code for a session.
 *
 * After Google redirects back, the frontend sends the `code`
 * query parameter to this function.
 */
const handleOAuthCallback = async (code) => {
  try {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    if (!clientId || !clientSecret) {
      return { error: { message: 'Missing GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET' } };
    }

    const callback =
      process.env.GOOGLE_AUTH_REDIRECT_URI ||
      `${process.env.CLIENT_URL}/auth/callback`;
    const oauth2Client = new google.auth.OAuth2(clientId, clientSecret, callback);
    const { tokens } = await oauth2Client.getToken(code);

    if (!tokens?.id_token) {
      return { error: { message: 'Google ID token not returned' } };
    }

    const ticket = await oauth2Client.verifyIdToken({
      idToken: tokens.id_token,
      audience: clientId,
    });
    const payload = ticket.getPayload();
    const email = payload?.email;
    if (!email) {
      return { error: { message: 'Google account email not available' } };
    }

    // Supabase fallback: create a one-time magiclink OTP server-side and verify it
    // immediately to obtain a normal Supabase session, without relying on
    // Supabase Google provider being enabled.
    const { data: linkData, error: linkError } = await supabaseAdmin.auth.admin.generateLink({
      type: 'magiclink',
      email,
      options: {
        data: {
          full_name: payload?.name || null,
          picture: payload?.picture || null,
        },
      },
    });
    if (linkError) return { error: linkError };

    const otp = linkData?.properties?.email_otp;
    if (!otp) {
      return { error: { message: 'Unable to generate OTP for Google login' } };
    }

    const { data, error } = await supabase.auth.verifyOtp({
      email,
      token: otp,
      type: 'magiclink',
    });
    if (error) return { error };

    if (data.user) {
      await ensureUserInPublicTable(
        {
          ...data.user,
          email,
          user_metadata: {
            ...(data.user.user_metadata || {}),
            full_name: payload?.name || data.user.user_metadata?.full_name || null,
          },
        },
        'google'
      );

      const tokenUpdates = {
        gmail_connected: true,
        gmail_connected_email: email,
        updated_at: new Date().toISOString(),
      };

      if (tokens.access_token) {
        tokenUpdates.gmail_access_token_encrypted = encryptText(tokens.access_token);
      }
      if (tokens.refresh_token) {
        tokenUpdates.gmail_refresh_token_encrypted = encryptText(tokens.refresh_token);
      }
      if (tokens.expiry_date) {
        tokenUpdates.gmail_token_expiry = new Date(tokens.expiry_date).toISOString();
      }

      await supabaseAdmin
        .from('users')
        .update(tokenUpdates)
        .eq('id', data.user.id);
    }

    return { data };
  } catch (err) {
    return { error: { message: err.message || 'Google callback failed' } };
  }
};

// ═══════════════════════════════════════
// PASSWORD MANAGEMENT
// ═══════════════════════════════════════

/**
 * Send a password reset email.
 * Supabase sends the email with a magic link.
 * The `redirectTo` URL is where the user lands after clicking the link.
 */
const resetPassword = async (email, redirectTo) => {
  const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo,
  });
  return { data, error };
};

/**
 * Update password for a logged-in user.
 * Creates a user-scoped Supabase client with the user's access token,
 * then calls updateUser to change the password.
 */
const updatePassword = async (accessToken, newPassword) => {
  const { createClient } = require('@supabase/supabase-js');
  const userClient = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_ANON_KEY,
    { global: { headers: { Authorization: `Bearer ${accessToken}` } } }
  );

  const { data, error } = await userClient.auth.updateUser({
    password: newPassword,
  });

  return { data, error };
};

// ═══════════════════════════════════════
// GMAIL CONNECTION STATUS
// ═══════════════════════════════════════

/**
 * Get Gmail connection status for a user.
 *
 * Gmail connection logic:
 *   - Google OAuth login → gmail_connected = true (automatic)
 *   - Email/Phone login  → gmail_connected = false
 *   - "Connect Gmail" button → gmail_connected = true (Phase 2)
 */
const getGmailStatus = async (userId) => {
  if (!supabaseAdmin) return { connected: false, provider: null };

  const { data, error } = await supabaseAdmin
    .from('users')
    .select('gmail_connected, auth_provider, gmail_connected_email, gmail_last_sync')
    .eq('id', userId)
    .single();

  if (error || !data) {
    return { connected: false, provider: null };
  }

  return {
    connected: data.gmail_connected,
    provider: data.auth_provider,
    connected_email: data.gmail_connected_email || null,
    last_sync: data.gmail_last_sync || null,
  };
};

/**
 * Mark Gmail as connected for a user.
 * Called when a user explicitly connects Gmail (Phase 2).
 */
const connectGmail = async (userId) => {
  if (!supabaseAdmin) return { error: { message: 'Admin client unavailable' } };

  const { data, error } = await supabaseAdmin
    .from('users')
    .update({ gmail_connected: true, updated_at: new Date().toISOString() })
    .eq('id', userId)
    .select()
    .single();

  return { data, error };
};

// ═══════════════════════════════════════
// USER PROFILE
// ═══════════════════════════════════════

/**
 * Get user profile from public.users WITH financial summary.
 *
 * Returns:
 *   - User info (id, email, name, etc.)
 *   - Transaction stats (count, total income, total expense, balance)
 *
 * Uses supabaseAdmin to bypass RLS (we already verified the user
 * via the protect middleware — req.user.id is trusted).
 */
const getUserProfile = async (userId) => {
  if (!supabaseAdmin) {
    return { error: { message: 'Admin client unavailable' } };
  }

  // ── 1. Fetch user profile ──
  const { data: user, error: userError } = await supabaseAdmin
    .from('users')
    .select('id, name, email, phone, auth_provider, gmail_connected, gmail_connected_email, gmail_last_sync, created_at')
    .eq('id', userId)
    .single();

  if (userError || !user) {
    return { error: userError || { message: 'User not found' } };
  }

  // ── 2. Fetch transaction summary in a single query ──
  const { data: transactions, error: txnError } = await supabaseAdmin
    .from('transactions')
    .select('type, amount')
    .eq('user_id', userId);

  // Default stats if query fails or no transactions
  let stats = {
    total_transactions: 0,
    total_income: 0,
    total_expense: 0,
    balance: 0,
  };

  if (!txnError && transactions && transactions.length > 0) {
    stats.total_transactions = transactions.length;

    for (const txn of transactions) {
      const amount = parseFloat(txn.amount) || 0;
      if (txn.type === 'income') {
        stats.total_income += amount;
      } else {
        stats.total_expense += amount;
      }
    }

    // Round to 2 decimal places
    stats.total_income = Math.round(stats.total_income * 100) / 100;
    stats.total_expense = Math.round(stats.total_expense * 100) / 100;
    stats.balance = Math.round((stats.total_income - stats.total_expense) * 100) / 100;
  }

  return {
    data: {
      ...user,
      is_admin: isAdminUser({ email: user.email }),
      stats,
    },
  };
};

// ═══════════════════════════════════════
// SIGN OUT
// ═══════════════════════════════════════

/**
 * Sign out the current user.
 * This invalidates the session on Supabase's side.
 */
const signOut = async () => {
  const { error } = await supabase.auth.signOut();
  return { error };
};

module.exports = {
  ensureUserInPublicTable,
  signUpWithEmail,
  signInWithEmail,
  sendPhoneOtp,
  verifyPhoneOtp,
  getGoogleOAuthUrl,
  handleOAuthCallback,
  resetPassword,
  updatePassword,
  getGmailStatus,
  connectGmail,
  getUserProfile,
  signOut,
};
