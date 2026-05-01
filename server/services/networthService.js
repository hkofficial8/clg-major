// ─────────────────────────────────────────────────────────────
// Net Worth Service
//
// Snapshot-based net worth tracking.
//   - calculateNetWorth: SUM(current_balance) from active bank_accounts
//   - takeSnapshot: UPSERT daily snapshot into networth_history
//   - getHistory: fetch time-series data for charting
//
// One snapshot per day (UNIQUE on user_id + date).
// Multiple transactions on the same day overwrite the same row.
// ─────────────────────────────────────────────────────────────

const { supabaseAdmin } = require('../config/db');
const logger = require('../utils/logger');

/**
 * Calculate current net worth from all active bank accounts.
 * @param {string} userId
 * @returns {Promise<number>}
 */
const calculateNetWorth = async (userId) => {
  const { data, error } = await supabaseAdmin
    .from('bank_accounts')
    .select('current_balance')
    .eq('user_id', userId)
    .eq('is_active', true);

  if (error) {
    logger.error('Failed to calculate net worth', { userId, error: error.message });
    throw error;
  }

  const total = (data || []).reduce((sum, acc) => sum + (parseFloat(acc.current_balance) || 0), 0);
  return Math.round(total * 100) / 100;
};

/**
 * Take a daily net worth snapshot (UPSERT).
 * @param {string} userId
 * @returns {Promise<object>} the upserted row
 */
const takeSnapshot = async (userId) => {
  const value = await calculateNetWorth(userId);
  const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD

  const { data, error } = await supabaseAdmin
    .from('networth_history')
    .upsert(
      { user_id: userId, value, date: today },
      { onConflict: 'user_id,date' }
    )
    .select()
    .single();

  if (error) {
    logger.error('Failed to take net worth snapshot', { userId, error: error.message });
    throw error;
  }

  logger.info(`Net worth snapshot: ₹${value} for user ${userId} on ${today}`);
  return data;
};

/**
 * Get net worth history for charting.
 * @param {string} userId
 * @param {string} [from] - ISO date string
 * @param {string} [to]   - ISO date string
 * @returns {Promise<Array<{date: string, value: number}>>}
 */
const getHistory = async (userId, from, to) => {
  let query = supabaseAdmin
    .from('networth_history')
    .select('date, value')
    .eq('user_id', userId)
    .order('date', { ascending: true });

  if (from) query = query.gte('date', from);
  if (to) query = query.lte('date', to);

  const { data, error } = await query;

  if (error) {
    logger.error('Failed to fetch net worth history', { userId, error: error.message });
    throw error;
  }

  return (data || []).map((row) => ({
    date: row.date,
    value: parseFloat(row.value) || 0,
  }));
};

/**
 * Get current net worth + account count.
 * @param {string} userId
 * @returns {Promise<{netWorth: number, accountCount: number}>}
 */
const getCurrentNetWorth = async (userId) => {
  const { data, error } = await supabaseAdmin
    .from('bank_accounts')
    .select('current_balance')
    .eq('user_id', userId)
    .eq('is_active', true);

  if (error) throw error;

  const accounts = data || [];
  const netWorth = accounts.reduce((sum, a) => sum + (parseFloat(a.current_balance) || 0), 0);

  return {
    netWorth: Math.round(netWorth * 100) / 100,
    accountCount: accounts.length,
  };
};

module.exports = {
  calculateNetWorth,
  takeSnapshot,
  getHistory,
  getCurrentNetWorth,
};
