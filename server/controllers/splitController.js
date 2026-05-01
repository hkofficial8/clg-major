const { supabaseAdmin } = require('../config/db');
const { sendSuccess, sendError } = require('../utils/apiResponse');

const getSplits = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const { data: txn, error: txnErr } = await supabaseAdmin
      .from('transactions')
      .select('id')
      .eq('id', id)
      .eq('user_id', userId)
      .single();

    if (txnErr || !txn) return sendError(res, 'Transaction not found', 404);

    const { data, error } = await supabaseAdmin
      .from('transaction_splits')
      .select('*')
      .eq('parent_id', id)
      .order('created_at', { ascending: true });

    if (error) throw error;
    return sendSuccess(res, 'Splits retrieved', { splits: data });
  } catch (err) {
    next(err);
  }
};

const createSplits = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const { splits } = req.body;

    const { data: txn, error: txnErr } = await supabaseAdmin
      .from('transactions')
      .select('id, amount')
      .eq('id', id)
      .eq('user_id', userId)
      .single();

    if (txnErr || !txn) return sendError(res, 'Transaction not found', 404);

    const splitTotal = splits.reduce((sum, s) => sum + s.amount, 0);
    const parentAmount = parseFloat(txn.amount);
    if (Math.abs(splitTotal - parentAmount) > 0.01) {
      return sendError(
        res,
        `Split total (${splitTotal.toFixed(2)}) must equal the transaction amount (${parentAmount.toFixed(2)})`,
        400,
      );
    }

    await supabaseAdmin
      .from('transaction_splits')
      .delete()
      .eq('parent_id', id);

    const rows = splits.map((s) => ({
      parent_id: id,
      user_id: userId,
      amount: s.amount,
      category: s.category || null,
      payee: s.payee || null,
    }));

    const { data, error } = await supabaseAdmin
      .from('transaction_splits')
      .insert(rows)
      .select();

    if (error) throw error;
    return sendSuccess(res, 'Splits created', { splits: data }, 201);
  } catch (err) {
    next(err);
  }
};

module.exports = { getSplits, createSplits };
