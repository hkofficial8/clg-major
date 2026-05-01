const { supabaseAdmin } = require('../config/db');
const {
  BROAD_CATEGORIES,
  canonicalCategory,
  reportingCategoryForExpense,
  rowMatchesCategory,
} = require('../lib/categoryReporting');

const MAX_TXN = 5000;

function toNum(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

/** Linked to a bank account — same idea as dashboard scoped analytics. */
function isLinkedAccount(r) {
  return r?.account_id != null && String(r.account_id).trim() !== '';
}

/** @deprecated use canonicalCategory — kept for callers importing normCategory */
function normCategory(c) {
  return canonicalCategory(c);
}

function utcMonthRange() {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = now.getUTCMonth();
  const start = new Date(Date.UTC(y, m, 1, 0, 0, 0, 0));
  const end = new Date(Date.UTC(y, m + 1, 0, 23, 59, 59, 999));
  return { fromIso: start.toISOString(), toIso: end.toISOString() };
}

/**
 * @param {string} userId
 * @param {'currentMonth'|'allTime'} timeframe
 */
async function getSummary(userId, timeframe) {
  const tf = timeframe === 'allTime' ? 'allTime' : 'currentMonth';
  let query = supabaseAdmin
    .from('transactions')
    .select('id, type, amount, category, tags, date, payee, account_id')
    .eq('user_id', userId);

  if (tf === 'currentMonth') {
    const { fromIso, toIso } = utcMonthRange();
    query = query.gte('date', fromIso).lte('date', toIso);
  }

  const { data: rows, error } = await query.order('date', { ascending: false }).limit(MAX_TXN);
  if (error) throw error;
  const list = rows || [];

  const uncategorizedRows = list.filter(
    (r) => canonicalCategory(r.category) === 'Uncategorized' && isLinkedAccount(r),
  );
  const uncategorizedCount = uncategorizedRows.length;
  /** Preview for UI: linked rows only, still missing a broad category (canonical Uncategorized). */
  const uncategorizedPreview = uncategorizedRows.slice(0, 12).map((r) => ({
    id: r.id,
    payee: r.payee ?? null,
    date: r.date,
    amount: r.amount,
    type: r.type,
  }));

  const spendByCat = new Map();
  for (const r of list) {
    if (r.type !== 'expense') continue;
    const cat = reportingCategoryForExpense(r);
    spendByCat.set(cat, (spendByCat.get(cat) || 0) + toNum(r.amount));
  }
  const uncategorizedLinkedSpend = list
    .filter(
      (r) =>
        r.type === 'expense' &&
        isLinkedAccount(r) &&
        reportingCategoryForExpense(r) === 'Uncategorized',
    )
    .reduce((s, r) => s + toNum(r.amount), 0);
  spendByCat.set('Uncategorized', Math.round(uncategorizedLinkedSpend * 100) / 100);

  const { data: budgets, error: bErr } = await supabaseAdmin
    .from('category_budgets')
    .select('id, category_name, monthly_limit')
    .eq('user_id', userId);
  if (bErr) throw bErr;

  const budgetByName = new Map((budgets || []).map((b) => [canonicalCategory(b.category_name), b]));

  const categories = BROAD_CATEGORIES.map((name) => {
    const b = budgetByName.get(name);
    return {
      name,
      totalSpent: Math.round((spendByCat.get(name) || 0) * 100) / 100,
      monthlyLimit: b ? toNum(b.monthly_limit) : null,
      budgetId: b?.id || null,
    };
  });

  const grandTotalExpenses = [...spendByCat.values()].reduce((a, v) => a + v, 0);

  return {
    timeframe: tf,
    uncategorizedCount,
    uncategorizedPreview,
    categories,
    grandTotalExpenses: Math.round(grandTotalExpenses * 100) / 100,
  };
}

/**
 * @param {string} userId
 * @param {string} categoryName URL-decoded category label
 * @param {'currentMonth'|'allTime'} timeframe
 */
async function getTransactionsByCategory(userId, categoryName, timeframe) {
  const tf = timeframe === 'allTime' ? 'allTime' : 'currentMonth';
  const target = canonicalCategory(categoryName);

  let query = supabaseAdmin
    .from('transactions')
    .select('*')
    .eq('user_id', userId)
    .order('date', { ascending: false })
    .limit(MAX_TXN);

  if (tf === 'currentMonth') {
    const { fromIso, toIso } = utcMonthRange();
    query = query.gte('date', fromIso).lte('date', toIso);
  }

  const { data: rows, error } = await query;
  if (error) throw error;

  const filtered = (rows || []).filter((r) => {
    if (!rowMatchesCategory(r, target)) return false;
    if (target === 'Uncategorized' && !isLinkedAccount(r)) return false;
    return true;
  });

  return { transactions: filtered, category: target, timeframe: tf };
}

/**
 * @param {string} userId
 * @param {string} categoryName
 * @param {number} monthlyLimit
 */
async function upsertBudget(userId, categoryName, monthlyLimit) {
  const name = canonicalCategory(categoryName);
  const now = new Date().toISOString();

  const { data: existing, error: findErr } = await supabaseAdmin
    .from('category_budgets')
    .select('id')
    .eq('user_id', userId)
    .eq('category_name', name)
    .maybeSingle();
  if (findErr) throw findErr;

  if (existing?.id) {
    const { data, error } = await supabaseAdmin
      .from('category_budgets')
      .update({ monthly_limit: monthlyLimit, updated_at: now })
      .eq('id', existing.id)
      .select()
      .single();
    if (error) throw error;
    return data;
  }

  const { data, error } = await supabaseAdmin
    .from('category_budgets')
    .insert({
      user_id: userId,
      category_name: name,
      monthly_limit: monthlyLimit,
      created_at: now,
      updated_at: now,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

module.exports = {
  getSummary,
  getTransactionsByCategory,
  upsertBudget,
  normCategory,
  canonicalCategory,
};
