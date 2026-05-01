const { supabaseAdmin } = require('../config/db');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const logger = require('../utils/logger');
const { adjustBalance } = require('../services/accountService');
const { takeSnapshot } = require('../services/networthService');

function advanceDate(dateStr, frequency) {
  const d = new Date(dateStr);
  switch (frequency) {
    case 'weekly':
      d.setDate(d.getDate() + 7);
      break;
    case 'monthly':
      d.setMonth(d.getMonth() + 1);
      break;
    case 'yearly':
      d.setFullYear(d.getFullYear() + 1);
      break;
  }
  return d.toISOString().split('T')[0];
}

async function assertAccountOwned(userId, accountId) {
  const { data, error } = await supabaseAdmin
    .from('bank_accounts')
    .select('id')
    .eq('id', accountId)
    .eq('user_id', userId)
    .eq('is_active', true)
    .maybeSingle();
  if (error) throw error;
  return !!data;
}

const createBill = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const {
      name,
      merchant_name,
      tag,
      linked_transaction_id,
      account_id,
      amount_type,
      amount,
      frequency,
      due_date,
      reminder_days_before,
      auto_detect,
      icon,
      status,
    } = req.body;

    const nextDue = due_date;
    // Resolve account_id for validation only — NOT stored on recurring_transactions.
    let resolvedAccountId = null;

    if (linked_transaction_id) {
      const { data: srcTxn, error: txnErr } = await supabaseAdmin
        .from('transactions')
        .select('id, account_id, amount, payee, description')
        .eq('id', linked_transaction_id)
        .eq('user_id', userId)
        .maybeSingle();
      if (txnErr) throw txnErr;
      if (!srcTxn) return sendError(res, 'Linked transaction not found', 404);
      resolvedAccountId = srcTxn.account_id || null;
    } else if (account_id) {
      const ok = await assertAccountOwned(userId, account_id);
      if (!ok) return sendError(res, 'Bank account not found or inactive', 404);
      resolvedAccountId = account_id;
    }

    // NOTE: account_id column does not exist on recurring_transactions yet.
    // We omit it from the insert and attach it virtually in the response.
    const { data, error } = await supabaseAdmin
      .from('recurring_transactions')
      .insert({
        user_id: userId,
        name,
        merchant_name: merchant_name || null,
        tag: tag || null,
        linked_transaction_id: linked_transaction_id || null,
        amount_type,
        amount: amount || null,
        frequency,
        due_date: due_date,
        next_due_date: nextDue,
        reminder_days_before: reminder_days_before ?? 3,
        auto_detect: auto_detect ?? true,
        icon: icon || null,
        status: status || 'active',
      })
      .select()
      .single();

    if (error) throw error;

    const { error: logErr } = await supabaseAdmin.from('bill_logs').insert({
      recurring_id: data.id,
      status: 'upcoming',
      date: nextDue,
      amount: amount || null,
    });

    if (logErr) {
      await supabaseAdmin.from('recurring_transactions').delete().eq('id', data.id).eq('user_id', userId);
      throw logErr;
    }

    logger.info(`Recurring bill "${name}" created by user ${userId}`);
    // Attach the resolved account_id virtually so the frontend has it.
    const bill = { ...data, account_id: resolvedAccountId };
    return sendSuccess(res, 'Bill created', { bill }, 201);
  } catch (err) {
    next(err);
  }
};

const getBills = async (req, res, next) => {
  try {
    const userId = req.user.id;

    let query = supabaseAdmin
      .from('recurring_transactions')
      .select('*')
      .eq('user_id', userId)
      .order('next_due_date', { ascending: true });

    if (req.query.status) {
      query = query.eq('status', req.query.status);
    }

    const { data, error } = await query;
    if (error) throw error;

    // Resolve account_id for each bill from its linked transaction (if any).
    const linkedIds = data
      .map((b) => b.linked_transaction_id)
      .filter(Boolean);
    let accountMap = {};
    if (linkedIds.length > 0) {
      const { data: txns } = await supabaseAdmin
        .from('transactions')
        .select('id, account_id')
        .in('id', linkedIds);
      if (txns) {
        for (const t of txns) accountMap[t.id] = t.account_id;
      }
    }

    const today = new Date().toISOString().split('T')[0];
    const bills = data.map((bill) => ({
      ...bill,
      account_id: accountMap[bill.linked_transaction_id] || null,
      is_overdue:
        bill.status === 'active' && bill.next_due_date != null && bill.next_due_date < today,
    }));

    return sendSuccess(res, 'Bills retrieved', { bills });
  } catch (err) {
    next(err);
  }
};

const getCalendar = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const month = req.query.month;
    if (!month) return sendError(res, 'month query param required (YYYY-MM)', 400);

    const startDate = `${month}-01`;
    const endParts = month.split('-');
    const endYear = parseInt(endParts[0], 10);
    const endMonth = parseInt(endParts[1], 10);
    const lastDay = new Date(endYear, endMonth, 0).getDate();
    const endDate = `${month}-${String(lastDay).padStart(2, '0')}`;

    const { data: logs, error: logErr } = await supabaseAdmin
      .from('bill_logs')
      .select('*, recurring:recurring_transactions(id, name, icon, user_id)')
      .gte('date', startDate)
      .lte('date', endDate);

    if (logErr) throw logErr;

    const userLogs = logs.filter((l) => l.recurring?.user_id === userId);

    const { data: bills, error: billErr } = await supabaseAdmin
      .from('recurring_transactions')
      .select('*')
      .eq('user_id', userId)
      .eq('status', 'active')
      .gte('next_due_date', startDate)
      .lte('next_due_date', endDate);

    if (billErr) throw billErr;

    const today = new Date().toISOString().split('T')[0];
    const entries = [];

    for (const log of userLogs) {
      entries.push({
        date: log.date,
        bill_id: log.recurring_id,
        bill_name: log.recurring?.name,
        icon: log.recurring?.icon,
        status: log.status,
        amount: log.amount,
      });
    }

    const loggedBillDates = new Set(
      userLogs.map((l) => `${l.recurring_id}_${l.date}`)
    );

    for (const bill of bills) {
      const key = `${bill.id}_${bill.next_due_date}`;
      if (!loggedBillDates.has(key)) {
        entries.push({
          date: bill.next_due_date,
          bill_id: bill.id,
          bill_name: bill.name,
          icon: bill.icon,
          status: bill.next_due_date < today ? 'overdue' : 'upcoming',
          amount: bill.amount,
        });
      }
    }

    entries.sort((a, b) => a.date.localeCompare(b.date));

    return sendSuccess(res, 'Calendar data', { entries });
  } catch (err) {
    next(err);
  }
};

const updateBillStatus = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const { status } = req.body;

    const { data, error } = await supabaseAdmin
      .from('recurring_transactions')
      .update({ status })
      .eq('id', id)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) {
      if (error.code === 'PGRST116') return sendError(res, 'Bill not found', 404);
      throw error;
    }

    return sendSuccess(res, 'Bill status updated', { bill: data });
  } catch (err) {
    next(err);
  }
};

const updateBill = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    // NOTE: account_id is NOT stored on recurring_transactions (column missing).
    const allowedFields = [
      'name',
      'merchant_name',
      'tag',
      'linked_transaction_id',
      'amount_type',
      'amount',
      'frequency',
      'due_date',
      'reminder_days_before',
      'auto_detect',
      'icon',
      'status',
    ];
    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    }

    if (updates.due_date && !updates.next_due_date) {
      updates.next_due_date = updates.due_date;
    }

    // account_id validation removed — column not on recurring_transactions.

    if (Object.keys(updates).length === 0) {
      return sendError(res, 'No fields to update', 400);
    }

    const { data, error } = await supabaseAdmin
      .from('recurring_transactions')
      .update(updates)
      .eq('id', id)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) {
      if (error.code === 'PGRST116') return sendError(res, 'Bill not found', 404);
      throw error;
    }

    return sendSuccess(res, 'Bill updated', { bill: data });
  } catch (err) {
    next(err);
  }
};

const payBill = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const { transaction_id: existingTxnId, amount, date } = req.body;

    const { data: bill, error: fetchErr } = await supabaseAdmin
      .from('recurring_transactions')
      .select('*')
      .eq('id', id)
      .eq('user_id', userId)
      .single();

    if (fetchErr || !bill) return sendError(res, 'Bill not found', 404);

    if (bill.status !== 'active') {
      return sendError(res, 'Only active bills can be marked paid', 400);
    }

    const payDate = date || new Date().toISOString().split('T')[0];
    const payAmount = amount != null ? amount : bill.amount;
    if (payAmount == null || Number(payAmount) <= 0) {
      return sendError(res, 'A positive amount is required to mark this bill paid', 400);
    }

    // Derive account from the linked transaction (account_id is not on recurring_transactions).
    let expenseAccountId = null;
    if (bill.linked_transaction_id) {
      const { data: srcTxn, error: srcErr } = await supabaseAdmin
        .from('transactions')
        .select('account_id')
        .eq('id', bill.linked_transaction_id)
        .eq('user_id', userId)
        .maybeSingle();
      if (srcErr) throw srcErr;
      expenseAccountId = srcTxn?.account_id || null;
    }

    let createdTxnId = existingTxnId || null;

    if (!createdTxnId) {
      if (!expenseAccountId) {
        return sendError(
          res,
          'Link this bill to a bank account (or link the source transaction to an account) before marking paid.',
          400,
        );
      }
      const okAcct = await assertAccountOwned(userId, expenseAccountId);
      if (!okAcct) return sendError(res, 'Bank account not found or inactive', 404);

      const dateIso = `${payDate}T12:00:00.000Z`;
      const { data: newTxn, error: insErr } = await supabaseAdmin
        .from('transactions')
        .insert({
          user_id: userId,
          type: 'expense',
          amount: payAmount,
          category: 'Bills',
          description: `Recurring bill: ${bill.name}`,
          date: dateIso,
          tags: ['bill-payment', id],
          notes: null,
          receipt_url: null,
          payee: bill.name,
          is_manual: true,
          account_id: expenseAccountId,
        })
        .select()
        .single();

      if (insErr) throw insErr;
      createdTxnId = newTxn.id;

      const delta = -parseFloat(payAmount);
      try {
        await adjustBalance(expenseAccountId, delta);
      } catch (balErr) {
        await supabaseAdmin.from('transactions').delete().eq('id', createdTxnId).eq('user_id', userId);
        logger.error('Bill pay: balance update failed', { userId, id, error: balErr.message });
        return sendError(res, 'Could not update account balance; payment was not recorded', 500);
      }
      takeSnapshot(userId).catch((err) => {
        logger.warn('Net worth snapshot after bill pay failed', { userId, error: err.message });
      });
    }

    const { data: log, error: logErr } = await supabaseAdmin
      .from('bill_logs')
      .insert({
        recurring_id: id,
        transaction_id: createdTxnId,
        status: 'paid',
        date: payDate,
        amount: payAmount,
      })
      .select()
      .single();

    if (logErr) {
      if (createdTxnId && !existingTxnId) {
        await supabaseAdmin.from('transactions').delete().eq('id', createdTxnId).eq('user_id', userId);
        try {
          await adjustBalance(expenseAccountId, parseFloat(payAmount));
        } catch (revErr) {
          logger.error('Bill pay rollback: balance reverse failed', { userId, error: revErr.message });
        }
      }
      throw logErr;
    }

    const newNextDue = advanceDate(bill.next_due_date, bill.frequency);

    const { data: updatedBill, error: updErr } = await supabaseAdmin
      .from('recurring_transactions')
      .update({
        last_paid_date: payDate,
        next_due_date: newNextDue,
      })
      .eq('id', id)
      .eq('user_id', userId)
      .select()
      .single();

    if (updErr) throw updErr;

    logger.info(`Bill ${id} marked paid by user ${userId}`);
    return sendSuccess(res, 'Bill marked as paid', {
      log,
      next_due_date: newNextDue,
      transaction_id: createdTxnId,
      bill: updatedBill,
    });
  } catch (err) {
    next(err);
  }
};

const getBillLogs = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const { data: bill, error: billErr } = await supabaseAdmin
      .from('recurring_transactions')
      .select('id')
      .eq('id', id)
      .eq('user_id', userId)
      .single();

    if (billErr || !bill) return sendError(res, 'Bill not found', 404);

    const { data: logs, error } = await supabaseAdmin
      .from('bill_logs')
      .select('*')
      .eq('recurring_id', id)
      .order('date', { ascending: false });

    if (error) throw error;

    return sendSuccess(res, 'Bill logs retrieved', { logs });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createBill,
  getBills,
  getCalendar,
  updateBill,
  updateBillStatus,
  payBill,
  getBillLogs,
};
