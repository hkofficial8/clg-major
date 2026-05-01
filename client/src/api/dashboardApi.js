import api from './client'

export const fetchProfile = async () => {
  const response = await api.get('/auth/me')
  return response.data
}

export const fetchAccounts = async () => {
  const response = await api.get('/accounts')
  return response.data
}

export const fetchNetWorth = async () => {
  const response = await api.get('/networth')
  return response.data
}

export const fetchNetWorthHistory = async (params = {}) => {
  const response = await api.get('/networth/history', { params })
  return response.data
}

/**
 * Dashboard-only: linked, non-excluded transactions on/after the tracking start date
 * (UTC date of earliest active bank account `created_at`; API still returns it as `financial_start_date`).
 * @param {{ limit?: number }} [params]
 */
export const fetchDashboardRecentTransactions = async (params = {}) => {
  const response = await api.get('/dashboard/recent-transactions', { params })
  return response.data
}
