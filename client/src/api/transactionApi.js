import api from './client'

export const fetchTransactions = async (params = {}) => {
  const response = await api.get('/transactions', { params })
  return response.data
}

export const fetchTransactionById = async (id) => {
  const response = await api.get(`/transactions/${encodeURIComponent(id)}`)
  return response.data
}

export const createTransaction = async (body) => {
  const response = await api.post('/transactions', body)
  return response.data
}

export const updateTransaction = async (id, body) => {
  const response = await api.put(`/transactions/${id}`, body)
  return response.data
}

export const deleteTransaction = async (id) => {
  const response = await api.delete(`/transactions/${id}`)
  return response.data
}

export const fetchGroups = async () => {
  const response = await api.get('/transactions/groups')
  return response.data
}

export const createGroup = async (name) => {
  const response = await api.post('/transactions/groups', { name })
  return response.data
}

export const deleteGroup = async (id) => {
  const response = await api.delete(`/transactions/groups/${id}`)
  return response.data
}

export const fetchSplits = async (txnId) => {
  const response = await api.get(`/transactions/${txnId}/splits`)
  return response.data
}

export const createSplits = async (txnId, splits) => {
  const response = await api.post(`/transactions/${txnId}/splits`, { splits })
  return response.data
}

/**
 * Link an unlinked transaction to a bank account (balance + net worth snapshot on server).
 */
export const linkTransaction = async (txnId, accountId) => {
  const response = await api.post(`/transactions/${txnId}/link`, { account_id: accountId })
  return response.data
}

/**
 * Compute linked vs unlinked counts from a full transaction list.
 * Uses existing getTransactions endpoint.
 */
export const fetchTransactionStats = async () => {
  // Fetch all with minimal overhead — just need account_id field
  const response = await api.get('/transactions', { params: { limit: 100, page: 1 } })
  const txns = response.data?.data?.transactions || []
  const linked = txns.filter(t => t.account_id).length
  const unlinked = txns.filter(t => !t.account_id).length
  return { linked, unlinked, total: txns.length }
}
