import { BROAD_CATEGORIES } from './broadCategories'

/**
 * Same rules as server `canonicalCategory` — keep in sync with `server/lib/categoryReporting.js`.
 */
export function canonicalCategoryClient(c) {
  const s = (c == null ? '' : String(c)).trim()
  if (!s) return 'Uncategorized'
  const lower = s.toLowerCase()
  if (lower === 'expense' || lower === 'income') return 'Uncategorized'
  for (const b of BROAD_CATEGORIES) {
    if (b.toLowerCase() === lower) return b
  }
  return 'Uncategorized'
}

export function isTxnUncategorized(txn) {
  return canonicalCategoryClient(txn?.category) === 'Uncategorized'
}

/** Row is linked to a bank account (has account_id). */
export function isTxnLinkedToAccount(txn) {
  return txn?.account_id != null && String(txn.account_id).trim() !== ''
}

/** Categorization page: needs a broad category and is on a linked account (not email-only / unlinked). */
export function isLinkedUncategorized(txn) {
  return isTxnLinkedToAccount(txn) && isTxnUncategorized(txn)
}
