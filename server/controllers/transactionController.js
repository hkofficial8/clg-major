const { supabaseAdmin } = require('../config/db');
const { isAdminDemoAccountId } = require('../lib/adminDummyBankAccounts');
const { canonicalCategory, categoryAfterAccountLink } = require('../lib/categoryReporting');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const logger = require('../utils/logger');
const { matchRecurring } = require('../services/billMatcher');
const { adjustBalance, getAccount } = require('../services/accountService');
const { takeSnapshot } = require('../services/networthService');

/** GET /transactions/:id — single row for deep links (ledger must own the row). */
const getTransaction = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const { data, error } = await supabaseAdmin
      .from('transactions')
      .select('*')
      .eq('id', id)
      .eq('user_id', userId)
      .maybeSingle();

    if (error) throw error;
    if (!data) return sendError(res, 'Transaction not found', 404);

    return sendSuccess(res, 'Transaction retrieved', { transaction: data });
  } catch (err) {
    next(err);
  }
};

const getTransactions = async (req, res, next) => {
  try {
    const userId = req.user.id;

    let query = supabaseAdmin
      .from('transactions')
      .select('*', { count: 'exact' })
      .eq('user_id', userId)
      .order('date', { ascending: false });

    if (req.query.type) query = query.eq('type', req.query.type);
    if (req.query.category) query = query.eq('category', req.query.category);
    if (req.query.from) query = query.gte('date', req.query.from);
    if (req.query.to) query = query.lte('date', req.query.to);

    if (req.query.is_bookmarked === 'true') query = query.eq('is_bookmarked', true);
    if (req.query.is_hidden === 'true') query = query.eq('is_hidden', true);
    if (req.query.is_hidden === 'false') query = query.eq('is_hidden', false);
    if (req.query.has_notes === 'true') query = query.not('notes', 'is', null);
    if (req.query.has_receipt === 'true') query = query.not('receipt_url', 'is', null);
    if (req.query.untagged === 'true') query = query.eq('tags', '[]');
    if (req.query.no_payee === 'true') query = query.is('payee', null);
    if (req.query.group_id) query = query.eq('group_id', req.query.group_id);
    if (req.query.search) {
      const s = `%${req.query.search}%`;
      query = query.or(`description.ilike.${s},category.ilike.${s},payee.ilike.${s},tags::text.ilike.${s}`);
    }

    const page = parseInt(req.query.page, 10) || 1;
    const limit = Math.min(parseInt(req.query.limit, 10) || 50, 100);
    const from = (page - 1) * limit;
    const to = from + limit - 1;
    query = query.range(from, to);

    const { data, error, count } = await query;
    if (error) throw error;

    return sendSuccess(res, 'Transactions retrieved', {
      transactions: data,
      pagination: { page, limit, total: count },
    });
  } catch (err) {
    next(err);
  }
};

const createTransaction = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { type, amount, category, description, date, tags, notes, receipt_url, payee, account_id } = req.body;

    if (account_id && isAdminDemoAccountId(account_id)) {
      return sendError(res, 'Cannot post transactions to demo bank accounts', 400);
    }

    const { data, error } = await supabaseAdmin
      .from('transactions')
      .insert({
        user_id: userId,
        type,
        amount,
        category: canonicalCategory(category),
        description: description || null,
        date: date || new Date().toISOString(),
        tags: tags || [],
        notes: notes || null,
        receipt_url: receipt_url || null,
        payee: payee || null,
        is_manual: true,
        account_id: account_id || null,
      })
      .select()
      .single();

    if (error) throw error;
    logger.info(`Transaction created by user ${userId}: ${type} ₹${amount}`);

    // ── Pipeline: update account balance + net worth snapshot ──
    if (account_id) {
      const delta = type === 'income' ? parseFloat(amount) : -parseFloat(amount);
      adjustBalance(account_id, delta)
        .then(() => takeSnapshot(userId))
        .catch((err) => logger.error('Balance/snapshot pipeline failed', { userId, error: err.message }));
    }

    matchRecurring(userId, data).catch((err) => logger.error('Bill match failed', err));
    return sendSuccess(res, 'Transaction created', { transaction: data }, 201);
  } catch (err) {
    next(err);
  }
};

/**
 * POST /transactions/:id/link — assign account_id, adjust balance, net worth snapshot.
 * Idempotent: if already linked to the same account, returns success with existing row.
 */
const linkTransaction = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const { account_id } = req.body;

    const { data: txn, error: fetchErr } = await supabaseAdmin
      .from('transactions')
      .select('*')
      .eq('id', id)
      .eq('user_id', userId)
      .single();

    if (fetchErr || !txn) {
      if (fetchErr?.code === 'PGRST116') return sendError(res, 'Transaction not found', 404);
      throw fetchErr;
    }

    if (txn.account_id) {
      if (txn.account_id === account_id) {
        return sendSuccess(res, 'Transaction already linked to this account', { transaction: txn });
      }
      return sendError(res, 'Transaction is already linked to an account', 409);
    }

    if (isAdminDemoAccountId(account_id)) {
      return sendError(res, 'Cannot link transactions to demo bank accounts', 400);
    }

    const account = await getAccount(userId, account_id);
    if (!account) return sendError(res, 'Account not found', 404);

    const nextCategory = categoryAfterAccountLink(txn);

    const { data: updated, error: updateErr } = await supabaseAdmin
      .from('transactions')
      .update({ account_id, category: nextCategory })
      .eq('id', id)
      .eq('user_id', userId)
      .select()
      .single();

    if (updateErr) throw updateErr;

    const delta = txn.type === 'income' ? parseFloat(txn.amount) : -parseFloat(txn.amount);
    try {
      await adjustBalance(account_id, delta);
    } catch (pipeErr) {
      logger.error('Link pipeline: balance update failed', { userId, id, error: pipeErr.message });
      await supabaseAdmin
        .from('transactions')
        .update({ account_id: null, category: txn.category })
        .eq('id', id)
        .eq('user_id', userId);
      return sendError(res, 'Could not update account balance; link was reverted', 500);
    }

    takeSnapshot(userId).catch((err) => {
      logger.warn('Net worth snapshot after link failed', { userId, error: err.message });
    });

    matchRecurring(userId, updated).catch((err) => logger.error('Bill match failed', err));
    logger.info(`Transaction ${id} linked to account ${account_id} for user ${userId}`);
    return sendSuccess(res, 'Transaction linked', { transaction: updated });
  } catch (err) {
    next(err);
  }
};

const updateTransaction = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const allowedFields = [
      'type', 'amount', 'category', 'description', 'date',
      'tags', 'notes', 'receipt_url', 'is_bookmarked', 'is_hidden',
      'group_id', 'payee',
    ];
    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    }

    if (updates.category !== undefined) {
      updates.category = canonicalCategory(updates.category);
    }

    if (Object.keys(updates).length === 0) {
      return sendError(res, 'No fields to update', 400);
    }

    const { data, error } = await supabaseAdmin
      .from('transactions')
      .update(updates)
      .eq('id', id)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) {
      if (error.code === 'PGRST116') return sendError(res, 'Transaction not found', 404);
      throw error;
    }

    return sendSuccess(res, 'Transaction updated', { transaction: data });
  } catch (err) {
    next(err);
  }
};

const deleteTransaction = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const { data: existing, error: fetchErr } = await supabaseAdmin
      .from('transactions')
      .select('id, is_manual, type, amount, account_id')
      .eq('id', id)
      .eq('user_id', userId)
      .single();

    if (fetchErr || !existing) return sendError(res, 'Transaction not found', 404);
    if (!existing.is_manual) return sendError(res, 'Only manually created transactions can be deleted', 403);

    const { error } = await supabaseAdmin
      .from('transactions')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) throw error;

    // ── Reverse balance change if linked to an account ──
    if (existing.account_id) {
      const reverseDelta = existing.type === 'income'
        ? -parseFloat(existing.amount)
        : parseFloat(existing.amount);
      adjustBalance(existing.account_id, reverseDelta)
        .then(() => takeSnapshot(userId))
        .catch((err) => logger.error('Reverse balance/snapshot failed', { userId, error: err.message }));
    }

    logger.info(`Transaction ${id} deleted by user ${userId}`);
    return sendSuccess(res, 'Transaction deleted');
  } catch (err) {
    next(err);
  }
};

// ════════════════════════════════════════════════════════
// NEW CODE — GET /api/transactions/summary
//
// Returns total income, total expense, and balance.
// Supports the same filters: ?type, ?category, ?from, ?to
// ════════════════════════════════════════════════════════
const getSummary = async (req, res, next) => {
  try {
    const userId = req.user.id;

    // Build filtered query
    let query = supabaseAdmin
      .from('transactions')
      .select('type, amount')
      .eq('user_id', userId);

    // ── Same filters as getTransactions ──
    if (req.query.type) query = query.eq('type', req.query.type);
    if (req.query.category) query = query.eq('category', req.query.category);
    if (req.query.from) query = query.gte('date', req.query.from);
    if (req.query.to) query = query.lte('date', req.query.to);

    const { data, error } = await query;

    if (error) throw error;

    // ── Calculate totals ──
    let totalIncome = 0;
    let totalExpense = 0;

    for (const txn of data) {
      const amount = parseFloat(txn.amount) || 0;
      if (txn.type === 'income') totalIncome += amount;
      else totalExpense += amount;
    }

    // Round to 2 decimals
    totalIncome = Math.round(totalIncome * 100) / 100;
    totalExpense = Math.round(totalExpense * 100) / 100;
    const balance = Math.round((totalIncome - totalExpense) * 100) / 100;

    return sendSuccess(res, 'Transaction summary', {
      summary: {
        total_transactions: data.length,
        total_income: totalIncome,
        total_expense: totalExpense,
        balance,
      },
    });
  } catch (err) {
    next(err);
  }
};

function eachMonthKeyInRange(fromDate, toDate) {
  const start = new Date(fromDate.getFullYear(), fromDate.getMonth(), 1);
  const end = new Date(toDate.getFullYear(), toDate.getMonth(), 1);
  if (start > end) return [];
  const keys = [];
  const cur = new Date(start);
  while (cur <= end) {
    keys.push(`${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}`);
    cur.setMonth(cur.getMonth() + 1);
  }
  return keys;
}

// GET /api/transactions/monthly-net — net cashflow per calendar month (same filters as summary)
const getMonthlyNet = async (req, res, next) => {
  try {
    const userId = req.user.id;

    let query = supabaseAdmin
      .from('transactions')
      .select('type, amount, date')
      .eq('user_id', userId);

    if (req.query.type) query = query.eq('type', req.query.type);
    if (req.query.category) query = query.eq('category', req.query.category);
    if (req.query.from) query = query.gte('date', req.query.from);
    if (req.query.to) query = query.lte('date', req.query.to);

    const { data, error } = await query;
    if (error) throw error;

    const bucket = new Map();
    for (const txn of data) {
      const d = new Date(txn.date);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const amount = parseFloat(txn.amount) || 0;
      const delta = txn.type === 'income' ? amount : -amount;
      bucket.set(key, (bucket.get(key) || 0) + delta);
    }

    let monthKeys = [];
    if (req.query.from && req.query.to) {
      monthKeys = eachMonthKeyInRange(new Date(req.query.from), new Date(req.query.to));
    } else {
      monthKeys = Array.from(bucket.keys()).sort();
    }

    if (monthKeys.length === 0 && bucket.size > 0) {
      monthKeys = Array.from(bucket.keys()).sort();
    }

    const points = monthKeys.map((key) => {
      const [y, m] = key.split('-').map(Number);
      const label = new Date(y, m - 1, 1)
        .toLocaleString('en-US', { month: 'short' })
        .toUpperCase();
      const raw = bucket.get(key) || 0;
      const value = Math.round(raw * 100) / 100;
      return { monthKey: key, label, value };
    });

    return sendSuccess(res, 'Monthly net cashflow', { points });
  } catch (err) {
    next(err);
  }
};

// ════════════════════════════════════════════════════════
// NEW CODE — GET /api/transactions/categories
//
// Groups transactions by category.
// Returns each category with its count, total amount, and type.
// Supports filters: ?type, ?from, ?to
//
// Example response:
//   { categories: [
//       { category: "Food", type: "expense", count: 5, total: 3200 },
//       { category: "Salary", type: "income", count: 1, total: 50000 },
//   ]}
// ════════════════════════════════════════════════════════
const getCategoryBreakdown = async (req, res, next) => {
  try {
    const userId = req.user.id;

    let query = supabaseAdmin
      .from('transactions')
      .select('type, amount, category')
      .eq('user_id', userId);

    // ── Filters ──
    if (req.query.type) query = query.eq('type', req.query.type);
    if (req.query.from) query = query.gte('date', req.query.from);
    if (req.query.to) query = query.lte('date', req.query.to);

    const { data, error } = await query;

    if (error) throw error;

    // ── Group by category ──
    const categoryMap = {};

    for (const txn of data) {
      const key = `${txn.category}_${txn.type}`;
      if (!categoryMap[key]) {
        categoryMap[key] = {
          category: txn.category,
          type: txn.type,
          count: 0,
          total: 0,
        };
      }
      categoryMap[key].count += 1;
      categoryMap[key].total += parseFloat(txn.amount) || 0;
    }

    // Convert to array and round totals
    const categories = Object.values(categoryMap).map((cat) => ({
      ...cat,
      total: Math.round(cat.total * 100) / 100,
    }));

    // Sort by total descending
    categories.sort((a, b) => b.total - a.total);

    return sendSuccess(res, 'Category breakdown', { categories });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getTransaction,
  getTransactions,
  createTransaction,
  linkTransaction,
  updateTransaction,
  deleteTransaction,
  getSummary,
  getMonthlyNet,
  getCategoryBreakdown,
};
