import api from './client'

export const fetchCategorizationSummary = async (userId, timeframe = 'currentMonth') => {
  const { data } = await api.get(`/categorization/${encodeURIComponent(userId)}/summary`, {
    params: { timeframe },
  })
  return data
}

export const fetchCategoryTransactions = async (userId, category, timeframe = 'currentMonth') => {
  const { data } = await api.get(
    `/categorization/${encodeURIComponent(userId)}/transactions/${encodeURIComponent(category)}`,
    { params: { timeframe } }
  )
  return data
}

export const saveCategoryBudget = async (userId, body) => {
  const { data } = await api.post(`/categorization/${encodeURIComponent(userId)}/budget`, body)
  return data
}
