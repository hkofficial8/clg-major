/**
 * In-memory admin demo bank accounts (not persisted). IDs use a stable prefix so
 * mutations can be rejected and the client can omit them from primary UI.
 * Must match client/src/lib/accountsExcludingDemo.js (ADMIN_DEMO_ACCOUNT_ID_PREFIX).
 */
const ADMIN_DEMO_ACCOUNT_ID_PREFIX = 'admin-demo-bank-'

const isAdminDemoAccountId = (id) => {
  if (id == null || id === '') return false
  return String(id).startsWith(ADMIN_DEMO_ACCOUNT_ID_PREFIX)
}

const nowIso = () => new Date().toISOString()

/** @param {string} userId */
const buildAdminDummyBankAccounts = (userId) => {
  const t = nowIso()
  const uid = String(userId || 'user')
  return [
    {
      id: `${ADMIN_DEMO_ACCOUNT_ID_PREFIX}savings-${uid}`,
      user_id: userId,
      bank_name: 'HDFC Bank',
      account_type: 'savings',
      nickname: 'Admin Demo Savings',
      last_four: '4242',
      initial_balance: 125000,
      current_balance: 125000,
      is_active: true,
      created_at: t,
      updated_at: t,
    },
    {
      id: `${ADMIN_DEMO_ACCOUNT_ID_PREFIX}credit-${uid}`,
      user_id: userId,
      bank_name: 'HDFC Bank',
      account_type: 'credit_card',
      nickname: 'Admin Demo Credit',
      last_four: '0001',
      initial_balance: -15230.5,
      current_balance: -15230.5,
      is_active: true,
      created_at: t,
      updated_at: t,
    },
  ]
}

module.exports = {
  ADMIN_DEMO_ACCOUNT_ID_PREFIX,
  isAdminDemoAccountId,
  buildAdminDummyBankAccounts,
}
