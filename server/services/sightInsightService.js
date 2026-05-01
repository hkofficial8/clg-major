const { supabaseAdmin } = require('../config/db');
const { parseTags } = require('../lib/categoryReporting');

const MAX_ROWS = 5000;

function toNum(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function utcMonthBounds() {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = now.getUTCMonth();
  const start = new Date(Date.UTC(y, m, 1, 0, 0, 0, 0));
  const last = new Date(Date.UTC(y, m + 1, 0, 23, 59, 59, 999));
  return { fromIso: start.toISOString(), toIso: last.toISOString() };
}

function fmtInr(n) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(n));
}

/** @param {{ category?: string|null, tags?: unknown }} row */
function categoryOrTagLabel(row) {
  const tags = parseTags(row.tags);
  if (tags.length > 0) {
    const first = String(tags[0]).trim().replace(/^#+/, '');
    return `#${first}`;
  }
  const c = (row.category != null && String(row.category).trim()) || '';
  return c || 'Uncategorized';
}

/**
 * Query 1: single heaviest expense this month (by amount descending).
 * @param {string} userId
 */
async function fetchHeaviestExpenseThisMonth(userId) {
  const { fromIso, toIso } = utcMonthBounds();
  const { data, error } = await supabaseAdmin
    .from('transactions')
    .select('amount, category, tags')
    .eq('user_id', userId)
    .eq('type', 'expense')
    .gte('date', fromIso)
    .lte('date', toIso)
    .order('amount', { ascending: false })
    .limit(1);
  if (error) throw error;
  return data?.[0] || null;
}

/**
 * Query 2: all expense rows this month for category totals.
 * @param {string} userId
 */
async function fetchMonthExpenseCategoryAmounts(userId) {
  const { fromIso, toIso } = utcMonthBounds();
  const { data, error } = await supabaseAdmin
    .from('transactions')
    .select('category, amount')
    .eq('user_id', userId)
    .eq('type', 'expense')
    .gte('date', fromIso)
    .lte('date', toIso)
    .limit(MAX_ROWS);
  if (error) throw error;
  return data || [];
}

/**
 * @param {string} userId
 * @returns {Promise<{ insights: Array<{ id: number, type: string, title: string, message: string }> }>}
 */
async function computeInsights(userId) {
  const [heaviestRow, amountRows] = await Promise.all([
    fetchHeaviestExpenseThisMonth(userId),
    fetchMonthExpenseCategoryAmounts(userId),
  ]);

  if (!amountRows.length) {
    return { insights: [] };
  }

  let heavy = heaviestRow;
  if (!heavy) {
    heavy = amountRows.reduce((best, r) => (toNum(r.amount) > toNum(best.amount) ? r : best), amountRows[0]);
  }

  const maxAmt = toNum(heavy.amount);
  const catTag = categoryOrTagLabel(heavy);

  const sumsByCategory = new Map();
  for (const r of amountRows) {
    const name = String(r.category ?? '').trim() || 'Uncategorized';
    sumsByCategory.set(name, (sumsByCategory.get(name) || 0) + toNum(r.amount));
  }

  let topCat = null;
  let topTotal = -1;
  for (const [name, total] of sumsByCategory.entries()) {
    if (total > topTotal) {
      topTotal = total;
      topCat = name;
    }
  }

  const heavyHitterObject = {
    id: 1,
    type: 'warning',
    title: 'Large Transaction Spotted',
    message: `Your largest single expense this month was ${fmtInr(maxAmt)} on ${catTag}.`,
  };

  const topBucketObject = {
    id: 2,
    type: 'info',
    title: 'Top Category',
    message: `You have spent the most money (${fmtInr(topTotal)}) in the ${topCat} category this month.`,
  };

  return { insights: [heavyHitterObject, topBucketObject] };
}

module.exports = { computeInsights };
