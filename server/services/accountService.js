// ─────────────────────────────────────────────────────────────
// Account Service
//
// Manages bank accounts for a user.
//   - create: insert + snapshot net worth
//   - getAll: fetch all active accounts
//   - getOne: fetch single account
//   - update: modify account details
//   - deactivate: soft-delete + re-snapshot
//
// Max 8 accounts per user (application-level enforcement).
// ─────────────────────────────────────────────────────────────

const { supabaseAdmin } = require('../config/db');
const logger = require('../utils/logger');
const { takeSnapshot } = require('./networthService');

const MAX_ACCOUNTS = 8;

/**
 * Create a new bank account.
 * current_balance is initialised to initial_balance.
 */
const createAccount = async (userId, accountData) => {
  // Check account limit
  const { count, error: countErr } = await supabaseAdmin
    .from('bank_accounts')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('is_active', true);

  if (countErr) throw countErr;
  if (count >= MAX_ACCOUNTS) {
    const err = new Error(`Maximum ${MAX_ACCOUNTS} accounts allowed`);
    err.statusCode = 400;
    throw err;
  }

  const { data, error } = await supabaseAdmin
    .from('bank_accounts')
    .insert({
      user_id: userId,
      bank_name: accountData.bank_name,
      account_type: accountData.account_type,
      nickname: accountData.nickname || null,
      last_four: accountData.last_four || null,
      initial_balance: accountData.initial_balance || 0,
      current_balance: accountData.initial_balance || 0, // ground zero
    })
    .select()
    .single();

  if (error) {
    logger.error('Failed to create account', { userId, error: error.message });
    throw error;
  }

  // Take net worth snapshot after adding account
  await takeSnapshot(userId).catch((err) => {
    logger.warn('Snapshot failed after account creation', { userId, error: err.message });
  });

  logger.info(`Account created: ${data.bank_name} (${data.account_type}) for user ${userId}`);
  return data;
};

/**
 * Get all active bank accounts for a user.
 */
const getAccounts = async (userId) => {
  const { data, error } = await supabaseAdmin
    .from('bank_accounts')
    .select('*')
    .eq('user_id', userId)
    .eq('is_active', true)
    .order('created_at', { ascending: true });

  if (error) throw error;
  return data || [];
};

/**
 * Get a single account by ID.
 */
const getAccount = async (userId, accountId) => {
  const { data, error } = await supabaseAdmin
    .from('bank_accounts')
    .select('*')
    .eq('id', accountId)
    .eq('user_id', userId)
    .single();

  if (error) {
    if (error.code === 'PGRST116') return null;
    throw error;
  }
  return data;
};

/**
 * Update account details. Optional `current_balance` sets the account balance explicitly
 * (dashboard adjustment); otherwise balance changes come from linked transactions.
 */
const updateAccount = async (userId, accountId, updates) => {
  const allowedFields = ['bank_name', 'account_type', 'nickname', 'last_four'];
  const filtered = {};
  for (const key of allowedFields) {
    if (updates[key] !== undefined) filtered[key] = updates[key];
  }

  if (updates.current_balance !== undefined) {
    const v = parseFloat(updates.current_balance);
    if (!Number.isFinite(v) || v < 0) {
      const err = new Error('current_balance must be a non-negative number');
      err.statusCode = 400;
      throw err;
    }
    filtered.current_balance = Math.round(v * 100) / 100;
  }

  if (Object.keys(filtered).length === 0) {
    const err = new Error('No valid fields to update');
    err.statusCode = 400;
    throw err;
  }

  filtered.updated_at = new Date().toISOString();

  const { data, error } = await supabaseAdmin
    .from('bank_accounts')
    .update(filtered)
    .eq('id', accountId)
    .eq('user_id', userId)
    .select()
    .single();

  if (error) {
    if (error.code === 'PGRST116') return null;
    throw error;
  }

  if (updates.current_balance !== undefined) {
    await takeSnapshot(userId).catch((err) => {
      logger.warn('Snapshot failed after balance adjustment', { userId, error: err.message });
    });
  }

  return data;
};

/**
 * Soft-delete: deactivate an account + re-snapshot net worth.
 */
const deactivateAccount = async (userId, accountId) => {
  const { data, error } = await supabaseAdmin
    .from('bank_accounts')
    .update({ is_active: false, updated_at: new Date().toISOString() })
    .eq('id', accountId)
    .eq('user_id', userId)
    .eq('is_active', true)
    .select()
    .single();

  if (error) {
    if (error.code === 'PGRST116') return null;
    throw error;
  }

  // Re-snapshot after deactivation
  await takeSnapshot(userId).catch((err) => {
    logger.warn('Snapshot failed after account deactivation', { userId, error: err.message });
  });

  logger.info(`Account deactivated: ${accountId} for user ${userId}`);
  return data;
};

/**
 * Update the current_balance of a bank account by a delta.
 * @param {string} accountId
 * @param {number} delta - positive for credit, negative for debit
 */
const adjustBalance = async (accountId, delta) => {
  // Fetch current balance
  const { data: account, error: fetchErr } = await supabaseAdmin
    .from('bank_accounts')
    .select('current_balance')
    .eq('id', accountId)
    .single();

  if (fetchErr) throw fetchErr;

  const newBalance = (parseFloat(account.current_balance) || 0) + delta;

  const { error: updateErr } = await supabaseAdmin
    .from('bank_accounts')
    .update({
      current_balance: Math.round(newBalance * 100) / 100,
      updated_at: new Date().toISOString(),
    })
    .eq('id', accountId);

  if (updateErr) throw updateErr;

  return Math.round(newBalance * 100) / 100;
};

module.exports = {
  createAccount,
  getAccounts,
  getAccount,
  updateAccount,
  deactivateAccount,
  adjustBalance,
  MAX_ACCOUNTS,
};
