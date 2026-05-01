/**
 * Admin demo rows use synthetic ids (see server/lib/adminDummyBankAccounts.js).
 * Keep the prefix in sync with ADMIN_DEMO_ACCOUNT_ID_PREFIX on the server.
 */
const ADMIN_DEMO_ACCOUNT_ID_PREFIX = 'admin-demo-bank-'

export function isAdminDemoAccountId(id) {
  if (id == null || id === '') return false
  return String(id).startsWith(ADMIN_DEMO_ACCOUNT_ID_PREFIX)
}

/** Real bank accounts for ledger pickers and primary dashboard views. */
export function accountsExcludingDemo(accounts) {
  if (!Array.isArray(accounts)) return []
  return accounts.filter((a) => a && !isAdminDemoAccountId(a.id))
}
