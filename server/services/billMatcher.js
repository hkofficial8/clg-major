const { supabaseAdmin } = require('../config/db');
const logger = require('../utils/logger');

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

async function matchRecurring(userId, transaction) {
  try {
    const { data: bills, error } = await supabaseAdmin
      .from('recurring_transactions')
      .select('*')
      .eq('user_id', userId)
      .eq('status', 'active')
      .eq('auto_detect', true);

    if (error || !bills?.length) return;

    const txnPayee = (transaction.payee || '').toLowerCase();
    const txnCategory = (transaction.category || '').toLowerCase();
    const txnTags = (transaction.tags || []).map((t) => t.toLowerCase());
    const txnAmount = parseFloat(transaction.amount) || 0;

    for (const bill of bills) {
      let matched = false;

      if (bill.merchant_name) {
        const merchant = bill.merchant_name.toLowerCase();
        if (txnPayee.includes(merchant) || txnCategory.includes(merchant)) {
          matched = true;
        }
      }

      if (!matched && bill.tag) {
        const tag = bill.tag.toLowerCase();
        if (txnTags.includes(tag) || txnCategory.includes(tag)) {
          matched = true;
        }
      }

      if (!matched) continue;

      if (bill.amount_type === 'fixed' && bill.amount) {
        const billAmt = parseFloat(bill.amount);
        const tolerance = billAmt * 0.05;
        if (Math.abs(txnAmount - billAmt) > tolerance) continue;
      }

      const newNextDue = advanceDate(bill.next_due_date, bill.frequency);

      await supabaseAdmin.from('bill_logs').insert({
        recurring_id: bill.id,
        transaction_id: transaction.id,
        status: 'paid',
        date: transaction.date ? transaction.date.split('T')[0] : new Date().toISOString().split('T')[0],
        amount: txnAmount,
      });

      await supabaseAdmin
        .from('recurring_transactions')
        .update({
          last_paid_date: transaction.date ? transaction.date.split('T')[0] : new Date().toISOString().split('T')[0],
          next_due_date: newNextDue,
        })
        .eq('id', bill.id);

      logger.info(`Auto-matched transaction ${transaction.id} to recurring bill ${bill.id} (${bill.name})`);
    }
  } catch (err) {
    logger.error('matchRecurring error:', err.message);
  }
}

module.exports = { matchRecurring };
