const { BROAD_CATEGORIES } = require('../constants/broadCategories');

/** @param {unknown} tags */
function parseTags(tags) {
  if (tags == null) return [];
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

/**
 * Map raw `transactions.category` to a canonical broad label.
 * Legacy parser values `Expense` / `Income` are not menu categories → Uncategorized.
 */
function canonicalCategory(c) {
  const s = (c == null ? '' : String(c)).trim();
  if (!s) return 'Uncategorized';
  const lower = s.toLowerCase();
  if (lower === 'expense' || lower === 'income') return 'Uncategorized';
  for (const b of BROAD_CATEGORIES) {
    if (b.toLowerCase() === lower) return b;
  }
  return 'Uncategorized';
}

/**
 * Expense rows only. Email-synced UPI rows were often auto-tagged Transfer; rebucket those to Other for reporting.
 * @param {{ type?: string, category?: string|null, tags?: unknown }} row
 */
function reportingCategoryForExpense(row) {
  const base = canonicalCategory(row.category);
  const tags = parseTags(row.tags).map((t) => t.toLowerCase());
  if (base === 'Transfer' && tags.includes('email-sync')) return 'Other';
  return base;
}

/**
 * Match a transaction to a broad category for list/detail APIs (expenses use reporting key).
 */
function rowMatchesCategory(row, targetCanon) {
  if (row.type === 'expense') {
    return reportingCategoryForExpense(row) === targetCanon;
  }
  return canonicalCategory(row.category) === targetCanon;
}

/**
 * When linking an unlinked row to a bank account, persist a broad category users can trust:
 * strip bogus Transfer / legacy Expense|Income; keep real picks (Health, Food, …).
 * @param {{ category?: string|null }} txn row before link
 */
function categoryAfterAccountLink(txn) {
  const raw = String(txn?.category || '').trim();
  const lower = raw.toLowerCase();
  if (!raw) return 'Uncategorized';
  if (lower === 'transfer' || lower === 'expense' || lower === 'income') {
    return 'Uncategorized';
  }
  return canonicalCategory(raw);
}

module.exports = {
  BROAD_CATEGORIES,
  parseTags,
  canonicalCategory,
  reportingCategoryForExpense,
  rowMatchesCategory,
  categoryAfterAccountLink,
};
