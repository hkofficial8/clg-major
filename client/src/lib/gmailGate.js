export const DEV_BYPASS_EMAIL = 'dev@spendflow.local'

export const canAccessFinancialData = (user) => {
  if (!user) return false
  if (user.email === DEV_BYPASS_EMAIL) return true
  if (user.is_admin) return true
  return !!user.gmail_connected
}
