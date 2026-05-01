const { supabaseAdmin } = require('../config/db');
const { reportingCategoryForExpense } = require('../lib/categoryReporting');

const MAX_ROWS = 5000;

/** Bills due on or before this calendar date (YYYY-MM-DD) are counted as "upcoming window" from today through +30 days inclusive. */
const UPCOMING_BILL_DAYS = 30;

function toNum(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function todayUtcDateString() {
  return new Date().toISOString().split('T')[0];
}

function addDaysDateString(yyyyMmDd, days) {
  const [y, m, d] = yyyyMmDd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().split('T')[0];
}

function daysBetweenDateStrings(fromYmd, toYmd) {
  const a = new Date(`${fromYmd}T00:00:00.000Z`).getTime();
  const b = new Date(`${toYmd}T00:00:00.000Z`).getTime();
  return Math.round((b - a) / (24 * 60 * 60 * 1000));
}

function monthRangeUtc(year, monthIndex0) {
  const start = new Date(Date.UTC(year, monthIndex0, 1, 0, 0, 0, 0));
  const end = new Date(Date.UTC(year, monthIndex0 + 1, 0, 23, 59, 59, 999));
  return { fromIso: start.toISOString(), toIso: end.toISOString() };
}

function currentAndPreviousMonthRanges() {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = now.getUTCMonth();
  const current = monthRangeUtc(y, m);
  const prevY = m === 0 ? y - 1 : y;
  const prevM = m === 0 ? 11 : m - 1;
  const previous = monthRangeUtc(prevY, prevM);
  return { current, previous };
}

function fmtInr(n) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(n));
}

function totalsIncomeExpense(rows) {
  let income = 0;
  let expense = 0;
  for (const r of rows) {
    const a = toNum(r.amount);
    if (r.type === 'income') income += a;
    else if (r.type === 'expense') expense += a;
  }
  income = Math.round(income * 100) / 100;
  expense = Math.round(expense * 100) / 100;
  return { income, expense, savings: Math.round((income - expense) * 100) / 100 };
}

function expenseTotalsByReportingCategory(rows) {
  const map = new Map();
  for (const r of rows) {
    if (r.type !== 'expense') continue;
    const cat = reportingCategoryForExpense(r);
    map.set(cat, (map.get(cat) || 0) + toNum(r.amount));
  }
  return map;
}

function topCategoryFromMap(map) {
  let name = null;
  let max = -1;
  for (const [k, v] of map.entries()) {
    if (v > max) {
      max = v;
      name = k;
    }
  }
  return name != null && max > 0 ? { name, total: Math.round(max * 100) / 100 } : null;
}

function donutFromMap(map, limit = 8) {
  const arr = [...map.entries()]
    .filter(([, v]) => v > 0)
    .map(([name, value]) => ({ name, value: Math.round(value * 100) / 100 }))
    .sort((a, b) => b.value - a.value)
    .slice(0, limit);
  return arr;
}

function topMerchantsFromRows(rows, limit = 5) {
  const byPayee = new Map();
  for (const r of rows) {
    if (r.type !== 'expense') continue;
    const p = (r.payee != null && String(r.payee).trim()) || '';
    if (!p) continue;
    const cur = byPayee.get(p) || { payee: p, count: 0, total: 0 };
    cur.count += 1;
    cur.total += toNum(r.amount);
    byPayee.set(p, cur);
  }
  return [...byPayee.values()]
    .sort((a, b) => b.count - a.count || b.total - a.total)
    .slice(0, limit)
    .map((m) => ({
      payee: m.payee,
      count: m.count,
      total: Math.round(m.total * 100) / 100,
    }));
}

async function fetchMonthTransactions(userId, fromIso, toIso) {
  const { data, error } = await supabaseAdmin
    .from('transactions')
    .select('type, amount, date, category, payee, account_id')
    .eq('user_id', userId)
    .gte('date', fromIso)
    .lte('date', toIso)
    .limit(MAX_ROWS);
  if (error) throw error;
  return data || [];
}

async function fetchActiveBills(userId) {
  const { data, error } = await supabaseAdmin
    .from('recurring_transactions')
    .select('id, name, amount, next_due_date, status, frequency')
    .eq('user_id', userId)
    .eq('status', 'active')
    .order('next_due_date', { ascending: true })
    .limit(25);
  if (error) throw error;
  return data || [];
}

function billListRows(bills, todayStr) {
  return bills.map((bill) => {
    const isOverdue =
      bill.status === 'active' && bill.next_due_date != null && bill.next_due_date < todayStr;
    let listStatus = bill.status || 'active';
    if (isOverdue) listStatus = 'overdue';
    else if (bill.next_due_date && bill.next_due_date >= todayStr) listStatus = 'upcoming';
    return {
      id: bill.id,
      name: bill.name,
      next_due_date: bill.next_due_date,
      amount: bill.amount != null ? toNum(bill.amount) : null,
      status: listStatus,
      is_overdue: isOverdue,
    };
  });
}

function upcomingBillsCountInWindow(bills, todayStr) {
  const end = addDaysDateString(todayStr, UPCOMING_BILL_DAYS);
  let n = 0;
  for (const b of bills) {
    if (b.status !== 'active' || !b.next_due_date) continue;
    const due = b.next_due_date;
    if (due >= todayStr && due <= end) n += 1;
  }
  return n;
}

function cashflowLabel(income, expense) {
  if (income <= 0 && expense > 0) return { label: 'Critical', savingsRatio: 0 };
  if (income <= 0 && expense <= 0) return { label: 'Good', savingsRatio: 0 };
  const ratio = expense / income;
  if (ratio < 0.75) return { label: 'Good', savingsRatio: Math.round((1 - ratio) * 1000) / 1000 };
  if (ratio < 0.95) return { label: 'Warning', savingsRatio: Math.round((1 - ratio) * 1000) / 1000 };
  return { label: 'Critical', savingsRatio: Math.round((1 - ratio) * 1000) / 1000 };
}

function buildHighlightCards({
  foodThis,
  foodLast,
  topCat,
  topCatTotal,
  soonBill,
  savingsNow,
  savingsPrev,
  topMerchant,
}) {
  const cards = [];

  if (foodLast > 0 && foodThis > foodLast) {
    const pct = Math.round(((foodThis - foodLast) / foodLast) * 100);
    cards.push({
      id: 'food-mom',
      title: `Food spending increased by ${pct}%`,
      description: 'Compared to last month, your food expenses are higher',
      badge: 'Trend',
      priority: 'high',
      accent: 'warning',
      action: { label: 'View Details', path: '/analytics' },
    });
  }

  if (topCat && topCatTotal > 0) {
    cards.push({
      id: 'top-category',
      title: `${topCat} is your highest expense`,
      description: `You spent ${fmtInr(topCatTotal)} this month`,
      badge: 'Spend',
      priority: 'medium',
      accent: 'info',
      action: { label: 'View Details', path: '/analytics' },
    });
  }

  if (soonBill) {
    cards.push({
      id: 'bill-soon',
      title: `${soonBill.name} due in ${soonBill.days} days`,
      description: 'Avoid missed subscription payments',
      badge: 'Bill',
      priority: 'high',
      accent: 'warning',
      action: { label: 'View Details', path: '/bills' },
    });
  }

  if (savingsNow > 0) {
    const improved =
      savingsPrev != null && savingsNow > savingsPrev && savingsPrev > 0;
    cards.push({
      id: 'savings-month',
      title: `You saved ${fmtInr(savingsNow)} this month`,
      description: improved
        ? 'Your savings improved compared to last month'
        : 'Income minus expenses for the current month',
      badge: 'Savings',
      priority: 'low',
      accent: 'success',
      action: { label: 'View Details', path: '/dashboard' },
    });
  }

  if (topMerchant && topMerchant.count > 0) {
    cards.push({
      id: 'top-merchant',
      title: `Most frequent merchant: ${topMerchant.payee}`,
      description: `${topMerchant.count} transactions this month`,
      badge: 'Habit',
      priority: 'medium',
      accent: 'info',
      action: { label: 'View Details', path: '/transactions' },
    });
  }

  return cards;
}

/**
 * @param {string} userId
 */
async function computeDashboard(userId) {
  const { current, previous } = currentAndPreviousMonthRanges();
  const todayStr = todayUtcDateString();

  const [rowsCur, rowsPrev, billsRaw] = await Promise.all([
    fetchMonthTransactions(userId, current.fromIso, current.toIso),
    fetchMonthTransactions(userId, previous.fromIso, previous.toIso),
    fetchActiveBills(userId),
  ]);

  let hasTransactions = rowsCur.length > 0 || rowsPrev.length > 0;
  if (!hasTransactions) {
    const { count, error: cntErr } = await supabaseAdmin
      .from('transactions')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId);
    if (!cntErr && (count || 0) > 0) hasTransactions = true;
  }

  const curTotals = totalsIncomeExpense(rowsCur);
  const prevTotals = totalsIncomeExpense(rowsPrev);

  const spendCur = expenseTotalsByReportingCategory(rowsCur);
  const spendPrev = expenseTotalsByReportingCategory(rowsPrev);

  const foodThis = spendCur.get('Food') || 0;
  const foodLast = spendPrev.get('Food') || 0;

  const top = topCategoryFromMap(spendCur);
  const categoryDonut = donutFromMap(spendCur);
  const topMerchants = topMerchantsFromRows(rowsCur, 5);

  const billsDecorated = billListRows(billsRaw, todayStr);
  const upcomingCount = upcomingBillsCountInWindow(billsRaw, todayStr);

  let soonBill = null;
  for (const b of billsRaw) {
    if (b.status !== 'active' || !b.next_due_date) continue;
    const days = daysBetweenDateStrings(todayStr, b.next_due_date);
    if (days >= 0 && days <= 7) {
      soonBill = { name: b.name, days };
      break;
    }
  }

  const cf = cashflowLabel(curTotals.income, curTotals.expense);

  const highlightCards = buildHighlightCards({
    foodThis,
    foodLast,
    topCat: top?.name,
    topCatTotal: top?.total ?? 0,
    soonBill,
    savingsNow: curTotals.savings,
    savingsPrev: prevTotals.savings,
    topMerchant: topMerchants[0] || null,
  });

  return {
    hasTransactions,
    monthlySummary: {
      totalIncome: curTotals.income,
      totalExpense: curTotals.expense,
      savings: curTotals.savings,
      upcomingBillsCount: upcomingCount,
    },
    cashflowHealth: {
      income: curTotals.income,
      expense: curTotals.expense,
      expenseShare: curTotals.income > 0 ? Math.min(1, curTotals.expense / curTotals.income) : curTotals.expense > 0 ? 1 : 0,
      savingsRatio: cf.savingsRatio,
      label: cf.label,
    },
    categoryDonut,
    upcomingBills: billsDecorated.slice(0, 8),
    topMerchants,
    highlightCards,
  };
}

module.exports = { computeDashboard };
