const { supabaseAdmin } = require('../config/db');
const logger = require('../utils/logger');
const { matchRecurring } = require('./billMatcher');

/**
 * Email-imported rows start as Uncategorized so users assign broad categories explicitly on Categorization.
 */
function categorizeTransaction() {
  return 'Uncategorized';
}

function mapEmailToTxn(userId, email, parsed) {
  return {
    user_id: userId,
    type: parsed.type,
    amount: parsed.amount,
    category: categorizeTransaction(),
    description: `${email.subject || 'Email transaction'} (${parsed.confidence})`,
    date: parsed.date || new Date().toISOString(),
    payee: parsed.merchant_name || 'Unknown',
    source: 'email',
    email_id: email.id,
    external_id: email.threadId || null,
    tags: ['email-sync'],
    is_manual: false,
  };
}

async function saveParsedTransactions(userId, parsedItems) {
  if (!parsedItems?.length) return { inserted: 0, duplicates: 0, skipped: 0 };

  let inserted = 0;
  let duplicates = 0;
  let skipped = 0;

  for (const item of parsedItems) {
    const row = mapEmailToTxn(userId, item.email, item.parsed);
    const { data, error } = await supabaseAdmin
      .from('transactions')
      .insert(row)
      .select()
      .single();

    if (error) {
      if (error.code === '23505' || String(error.message || '').toLowerCase().includes('duplicate')) {
        duplicates += 1;
        continue;
      }
      logger.warn('Email transaction insert failed', {
        userId,
        emailId: row.email_id,
        error: error.message,
      });
      skipped += 1;
      continue;
    }

    inserted += 1;
    matchRecurring(userId, data).catch((err) => {
      logger.warn('matchRecurring failed for email txn', { userId, txnId: data.id, error: err.message });
    });
  }

  return { inserted, duplicates, skipped };
}

module.exports = { saveParsedTransactions, categorizeTransaction };
