/**
 * Dashboard data service
 *
 * Dashboard "Recent transactions" is intentionally narrower than the Transactions tab:
 * - Only rows linked to a bank account (account_id IS NOT NULL)
 * - Only on/after the user's financial tracking start = **UTC date of earliest active bank_accounts.created_at**
 * - Excludes hidden / "excluded" rows (is_hidden = false)
 * - Always scoped by user_id (caller must pass authenticated user id)
 */

const { supabaseAdmin } = require('../config/db');
const logger = require('../utils/logger');

const DEFAULT_RECENT_LIMIT = 10;

/**
 * @param {{ bank_name?: string|null, nickname?: string|null, last_four?: string|null }} account
 * @returns {string|null}
 */
function formatLinkedAccountName(account) {
  if (!account) return null;
  const title = account.nickname || account.bank_name || 'Account';
  const tail = account.last_four ? ` · •••• ${account.last_four}` : '';
  return `${title}${tail}`;
}

/**
 * Calendar date (YYYY-MM-DD) when SpendFlow tracking starts for this user:
 * UTC date of the **earliest active** bank account's `created_at`.
 * Does not read `users` (works without `users.financial_start_date` column).
 *
 * @param {string} userId
 * @returns {Promise<string|null>} YYYY-MM-DD or null if user has no active accounts
 */
async function resolveFinancialStartDate(userId) {
  const { data: earliest, error: acctErr } = await supabaseAdmin
    .from('bank_accounts')
    .select('created_at')
    .eq('user_id', userId)
    .eq('is_active', true)
    .order('created_at', { ascending: true })
    .limit(1);

  if (acctErr) {
    logger.error('resolveFinancialStartDate failed', { userId, error: acctErr.message });
    throw acctErr;
  }
  if (!earliest?.length) return null;

  return new Date(earliest[0].created_at).toISOString().slice(0, 10);
}

/**
 * Latest linked, non-excluded transactions on/after financial start date.
 *
 * @param {string} userId
 * @param {{ limit?: number }} [opts]
 */
async function listRecentDashboardTransactions(userId, opts = {}) {
  const limit = Math.min(Math.max(Number(opts.limit) || DEFAULT_RECENT_LIMIT, 1), 50);

  const startDate = await resolveFinancialStartDate(userId);
  if (!startDate) {
    return { financial_start_date: null, transactions: [] };
  }

  const startIso = `${startDate}T00:00:00.000Z`;

  const { data: txns, error: txErr } = await supabaseAdmin
    .from('transactions')
    .select(
      'id, user_id, account_id, type, amount, category, description, payee, date, is_manual, source, created_at'
    )
    .eq('user_id', userId)
    .not('account_id', 'is', null)
    .eq('is_hidden', false)
    .gte('date', startIso)
    .order('date', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(limit);

  if (txErr) throw txErr;

  if (!txns?.length) {
    return { financial_start_date: startDate, transactions: [] };
  }

  const accountIds = [...new Set(txns.map((t) => t.account_id).filter(Boolean))];

  const { data: accounts, error: acctErr } = await supabaseAdmin
    .from('bank_accounts')
    .select('id, bank_name, nickname, last_four')
    .eq('user_id', userId)
    .eq('is_active', true)
    .in('id', accountIds);

  if (acctErr) throw acctErr;

  const byId = Object.fromEntries((accounts || []).map((a) => [a.id, a]));

  const transactions = txns.map((t) => ({
    ...t,
    linked_account_name: formatLinkedAccountName(byId[t.account_id]),
  }));

  return { financial_start_date: startDate, transactions };
}

module.exports = {
  resolveFinancialStartDate,
  listRecentDashboardTransactions,
  formatLinkedAccountName,
  DEFAULT_RECENT_LIMIT,
};
