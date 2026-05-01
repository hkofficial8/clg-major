/**
 * Financial analytics — scoped transactions only:
 * - account_id IS NOT NULL (linked)
 * - is_hidden = false (not excluded)
 * - date >= financial tracking start (UTC date of earliest active bank_accounts.created_at)
 */

const { supabaseAdmin } = require('../config/db');
const { resolveFinancialStartDate } = require('./dashboardService');
const { reportingCategoryForExpense } = require('../lib/categoryReporting');

const MAX_ROWS = 10000;

const toNum = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

/** @param {unknown} tags */
function parseTags(tags) {
  if (!tags) return [];
  if (Array.isArray(tags)) return tags.map((t) => String(t).trim()).filter(Boolean);
  if (typeof tags === 'string') {
    try {
      const j = JSON.parse(tags);
      return Array.isArray(j) ? j.map((t) => String(t).trim()).filter(Boolean) : [];
    } catch {
      return [];
    }
  }
  return [];
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

function round1(n) {
  return Math.round(n * 10) / 10;
}

/** @param {string} iso */
function utcYearMonth(iso) {
  const d = new Date(iso);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() };
}

function monthRangeUtc(y, m0) {
  const start = new Date(Date.UTC(y, m0, 1, 0, 0, 0, 0));
  const end = new Date(Date.UTC(y, m0 + 1, 0, 23, 59, 59, 999));
  return { startIso: start.toISOString(), endIso: end.toISOString() };
}

function inUtcMonth(iso, y, m0) {
  const d = new Date(iso);
  return d.getUTCFullYear() === y && d.getUTCMonth() === m0;
}

/**
 * @param {string} userId
 * @param {string} fromIso
 * @param {string} toIso
 */
async function fetchScopedTransactions(userId, fromIso, toIso) {
  const trackingDay = await resolveFinancialStartDate(userId);
  if (!trackingDay) {
    return { rows: [], trackingStartDate: null };
  }

  const floorIso = `${trackingDay}T00:00:00.000Z`;
  const from = new Date(fromIso) < new Date(floorIso) ? floorIso : fromIso;

  const { data, error } = await supabaseAdmin
    .from('transactions')
    .select('amount, type, category, tags, date, payee')
    .eq('user_id', userId)
    .not('account_id', 'is', null)
    .eq('is_hidden', false)
    .gte('date', from)
    .lte('date', toIso)
    .order('date', { ascending: false })
    .limit(MAX_ROWS);

  if (error) throw error;

  return { rows: data || [], trackingStartDate: trackingDay };
}

async function loadTwoMonthWindow(userId) {
  const trackingDay = await resolveFinancialStartDate(userId);
  if (!trackingDay) {
    return {
      rows: [],
      thisRows: [],
      prevRows: [],
      trackingStartDate: null,
      thisMonth: null,
      prevMonth: null,
    };
  }

  const now = new Date();
  const ty = now.getUTCFullYear();
  const tm = now.getUTCMonth();
  const thisMonth = monthRangeUtc(ty, tm);
  const py = tm === 0 ? ty - 1 : ty;
  const pm = tm === 0 ? 11 : tm - 1;
  const prevMonth = monthRangeUtc(py, pm);

  const trackingFloor = new Date(`${trackingDay}T00:00:00.000Z`);
  const prevStart = new Date(prevMonth.startIso);
  const effectiveFrom = trackingFloor > prevStart ? trackingFloor.toISOString() : prevMonth.startIso;

  const { rows, trackingStartDate } = await fetchScopedTransactions(
    userId,
    effectiveFrom,
    thisMonth.endIso
  );

  const thisRows = rows.filter((r) => inUtcMonth(r.date, ty, tm));
  const prevRows = rows.filter((r) => inUtcMonth(r.date, py, pm));

  return {
    rows,
    thisRows,
    prevRows,
    trackingStartDate,
    thisMonth: { label: `${ty}-${String(tm + 1).padStart(2, '0')}`, ...thisMonth },
    prevMonth: { label: `${py}-${String(pm + 1).padStart(2, '0')}`, ...prevMonth },
  };
}

function sumByType(rows, type) {
  return rows.filter((r) => r.type === type).reduce((s, r) => s + toNum(r.amount), 0);
}

function expenses(rows) {
  return rows.filter((r) => r.type === 'expense');
}

function groupCategorySpend(expRows) {
  const map = new Map();
  for (const r of expRows) {
    const c = reportingCategoryForExpense(r);
    map.set(c, (map.get(c) || 0) + toNum(r.amount));
  }
  return map;
}

/**
 * Current calendar month (UTC), linked + non-hidden + on/after tracking start.
 * Spending grouped by transaction tags (equal split when multiple tags; untagged → "Uncategorized").
 * @param {string} userId
 */
async function getSpendingForUser(userId) {
  const trackingDay = await resolveFinancialStartDate(userId);
  const now = new Date();
  const ty = now.getUTCFullYear();
  const tm = now.getUTCMonth();
  const thisMonth = monthRangeUtc(ty, tm);
  const monthLabel = `${ty}-${String(tm + 1).padStart(2, '0')}`;

  if (!trackingDay) {
    return {
      summary: {
        totalSpent: 0,
        savingsEstimate: 0,
        highestExpense: null,
        topTag: null,
      },
      breakdown: [],
      trackingStartDate: null,
      monthLabel,
    };
  }

  const floorIso = `${trackingDay}T00:00:00.000Z`;
  const from =
    new Date(thisMonth.startIso) < new Date(floorIso) ? floorIso : thisMonth.startIso;

  const { rows, trackingStartDate } = await fetchScopedTransactions(
    userId,
    from,
    thisMonth.endIso
  );

  const thisRows = rows.filter((r) => inUtcMonth(r.date, ty, tm));
  const expRows = thisRows.filter((r) => r.type === 'expense');
  const totalSpent = expRows.reduce((s, r) => s + toNum(r.amount), 0);
  const totalIncome = thisRows.filter((r) => r.type === 'income').reduce((s, r) => s + toNum(r.amount), 0);
  const savingsEstimate = round2(totalIncome - totalSpent);

  let highestExpense = null;
  for (const r of expRows) {
    const amt = toNum(r.amount);
    if (!highestExpense || amt > highestExpense.amount) {
      highestExpense = {
        amount: amt,
        payee: r.payee || null,
        date: r.date,
      };
    }
  }
  if (highestExpense) highestExpense = { ...highestExpense, amount: round2(highestExpense.amount) };

  /** @type {Map<string, { displayName: string, value: number }>} */
  const tagMap = new Map();
  for (const r of expRows) {
    const amt = toNum(r.amount);
    const tags = parseTags(r.tags).filter(Boolean);
    if (tags.length === 0) {
      const key = 'uncategorized';
      const cur = tagMap.get(key) || { displayName: 'Uncategorized', value: 0 };
      cur.value += amt;
      tagMap.set(key, cur);
    } else {
      const share = amt / tags.length;
      for (const raw of tags) {
        const t = String(raw).trim();
        if (!t) continue;
        const lk = t.toLowerCase();
        const cur = tagMap.get(lk) || { displayName: t, value: 0 };
        cur.value += share;
        tagMap.set(lk, cur);
      }
    }
  }

  const breakdown = [...tagMap.values()]
    .map((v) => ({
      name: v.displayName,
      value: round2(v.value),
      percentage: totalSpent > 0 ? round1((v.value / totalSpent) * 100) : 0,
    }))
    .filter((b) => b.value > 0)
    .sort((a, b) => b.value - a.value);

  const topTag = breakdown.length > 0 ? breakdown[0].name : null;

  return {
    summary: {
      totalSpent: round2(totalSpent),
      savingsEstimate,
      highestExpense,
      topTag,
    },
    breakdown,
    trackingStartDate,
    monthLabel,
  };
}

async function getCategorySummary(userId) {
  const { thisRows, prevRows, trackingStartDate, thisMonth } = await loadTwoMonthWindow(userId);
  const exp = expenses(thisRows);
  const totalSpent = exp.reduce((s, r) => s + toNum(r.amount), 0);
  const catMap = groupCategorySpend(exp);
  let topCategory = null;
  let topCategoryAmount = 0;
  for (const [name, amt] of catMap) {
    if (amt > topCategoryAmount) {
      topCategoryAmount = amt;
      topCategory = name;
    }
  }

  let highestExpense = null;
  for (const r of exp) {
    const amt = toNum(r.amount);
    if (!highestExpense || amt > highestExpense.amount) {
      highestExpense = {
        amount: amt,
        payee: r.payee || null,
        category: reportingCategoryForExpense(r),
        date: r.date,
      };
    }
  }

  const totalIncome = sumByType(thisRows, 'income');
  const savingsEstimate = Math.round((totalIncome - totalSpent) * 100) / 100;

  const prevExpTotal = expenses(prevRows).reduce((s, r) => s + toNum(r.amount), 0);

  return {
    trackingStartDate,
    period: thisMonth
      ? { label: thisMonth.label, start: thisMonth.startIso, end: thisMonth.endIso }
      : null,
    totalSpent: Math.round(totalSpent * 100) / 100,
    topCategory,
    topCategoryAmount: Math.round(topCategoryAmount * 100) / 100,
    highestExpense,
    totalIncome: Math.round(totalIncome * 100) / 100,
    savingsEstimate,
    previousMonthSpend: Math.round(prevExpTotal * 100) / 100,
    currency: 'INR',
  };
}

async function getCategoryChart(userId) {
  const { thisRows, prevRows, trackingStartDate, thisMonth } = await loadTwoMonthWindow(userId);
  const catMap = groupCategorySpend(expenses(thisRows));
  const prevMap = groupCategorySpend(expenses(prevRows));
  const total = [...catMap.values()].reduce((a, b) => a + b, 0);
  const items = [...catMap.entries()]
    .map(([category, amount]) => {
      const last = prevMap.get(category) || 0;
      let changePct = 0;
      if (last > 0) changePct = Math.round(((amount - last) / last) * 1000) / 10;
      else if (amount > 0) changePct = 100;
      let trend = 'flat';
      if (changePct > 1) trend = 'up';
      if (changePct < -1) trend = 'down';
      return {
        category,
        amount: Math.round(amount * 100) / 100,
        percent: total > 0 ? Math.round((amount / total) * 1000) / 10 : 0,
        trend,
        changePct,
      };
    })
    .sort((a, b) => b.amount - a.amount);

  return {
    trackingStartDate,
    month: thisMonth?.label || null,
    totalDebit: Math.round(total * 100) / 100,
    items,
  };
}

async function getMonthlyComparison(userId) {
  const { thisRows, prevRows, thisMonth, prevMonth } = await loadTwoMonthWindow(userId);
  const thisMap = groupCategorySpend(expenses(thisRows));
  const prevMap = groupCategorySpend(expenses(prevRows));
  const categories = new Set([...thisMap.keys(), ...prevMap.keys()]);
  const out = [];
  for (const category of categories) {
    const thisMonthAmt = thisMap.get(category) || 0;
    const lastMonthAmt = prevMap.get(category) || 0;
    let changePct = 0;
    if (lastMonthAmt > 0) {
      changePct = Math.round(((thisMonthAmt - lastMonthAmt) / lastMonthAmt) * 1000) / 10;
    } else if (thisMonthAmt > 0) {
      changePct = 100;
    }
    let trend = 'flat';
    if (changePct > 1) trend = 'up';
    if (changePct < -1) trend = 'down';
    out.push({
      category,
      thisMonth: Math.round(thisMonthAmt * 100) / 100,
      lastMonth: Math.round(lastMonthAmt * 100) / 100,
      changePct,
      trend,
    });
  }
  out.sort((a, b) => b.thisMonth - a.thisMonth);
  return {
    thisMonthLabel: thisMonth?.label,
    prevMonthLabel: prevMonth?.label,
    categories: out,
  };
}

async function getTagInsights(userId) {
  const { thisRows, trackingStartDate, thisMonth } = await loadTwoMonthWindow(userId);
  const tagMap = new Map();
  for (const r of expenses(thisRows)) {
    const amt = toNum(r.amount);
    for (const tag of parseTags(r.tags)) {
      const key = tag.toLowerCase();
      const cur = tagMap.get(key) || { tag: key, amount: 0, count: 0 };
      cur.amount += amt;
      cur.count += 1;
      tagMap.set(key, cur);
    }
  }
  const tags = [...tagMap.values()]
    .map((t) => ({
      ...t,
      amount: Math.round(t.amount * 100) / 100,
    }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 24);

  return { trackingStartDate, month: thisMonth?.label || null, tags };
}

async function getAiInsights(userId) {
  const summary = await getCategorySummary(userId);
  const comparison = await getMonthlyComparison(userId);
  const insights = [];
  let id = 0;
  const add = (title, body, severity = 'info') => {
    insights.push({ id: String(++id), title, body, severity });
  };

  const prev = summary.previousMonthSpend || 0;
  const cur = summary.totalSpent || 0;
  if (prev > 0 && cur > prev * 1.1) {
    const pct = Math.round(((cur - prev) / prev) * 100);
    add(
      'Spending velocity',
      `Total outflows are ${pct}% higher than last month. Review discretionary categories.`,
      'warn'
    );
  } else if (prev > 0 && cur < prev * 0.85) {
    const pct = Math.round(((prev - cur) / prev) * 100);
    add('Spending cooled', `You spent ${pct}% less than last month across linked accounts.`, 'positive');
  }

  if (summary.savingsEstimate > 0) {
    add(
      'Cash-flow positive',
      `Income exceeded expenses by ₹${summary.savingsEstimate.toLocaleString('en-IN')} this month (linked activity only).`,
      'positive'
    );
  } else if (summary.savingsEstimate < 0 && summary.totalIncome > 0) {
    add(
      'Cash-flow gap',
      `Outflows exceeded income by ₹${Math.abs(summary.savingsEstimate).toLocaleString('en-IN')} this month.`,
      'warn'
    );
  }

  if (summary.topCategory && summary.totalSpent > 0) {
    const share = Math.round((summary.topCategoryAmount / summary.totalSpent) * 100);
    if (share >= 38) {
      add(
        'Category concentration',
        `${summary.topCategory} represents ${share}% of spending — consider splitting budgets or tagging sub-spend.`,
        'info'
      );
    }
  }

  for (const row of comparison.categories.slice(0, 8)) {
    if (row.lastMonth <= 0 || row.thisMonth <= 0) continue;
    if (row.changePct >= 25) {
      add(
        `${row.category} up sharply`,
        `${row.category} is ${row.changePct}% higher vs last month (₹${row.thisMonth.toLocaleString('en-IN')} vs ₹${row.lastMonth.toLocaleString('en-IN')}).`,
        'warn'
      );
    }
    if (row.changePct <= -20) {
      add(
        `${row.category} down`,
        `${row.category} fell ${Math.abs(row.changePct)}% month over month.`,
        'positive'
      );
    }
  }

  const travelish = comparison.categories.filter(
    (c) => /travel|trip|flight|hotel/i.test(c.category) && c.thisMonth > 0
  );
  const travelSum = travelish.reduce((s, c) => s + c.thisMonth, 0);
  if (summary.totalSpent > 0 && travelSum / summary.totalSpent >= 0.22) {
    add(
      'Travel weight',
      `Travel-related categories are ${Math.round((travelSum / summary.totalSpent) * 100)}% of this month's outflows.`,
      'info'
    );
  }

  if (
    summary.highestExpense &&
    summary.highestExpense.amount >= summary.totalSpent * 0.35 &&
    summary.totalSpent > 0
  ) {
    add(
      'Large single charge',
      `Your largest debit (₹${summary.highestExpense.amount.toLocaleString('en-IN')}${summary.highestExpense.payee ? ` · ${summary.highestExpense.payee}` : ''}) is a big share of monthly spend.`,
      'info'
    );
  }

  if (insights.length === 0) {
    add('Building your picture', 'Link more transactions to accounts and keep categories consistent for richer insights next month.', 'info');
  }

  return { insights, generatedAt: new Date().toISOString() };
}

module.exports = {
  getCategorySummary,
  getCategoryChart,
  getMonthlyComparison,
  getTagInsights,
  getAiInsights,
  getSpendingForUser,
  fetchScopedTransactions,
  loadTwoMonthWindow,
};
