import api from './client'

/**
 * Tag-based spending for the current month (summary + breakdown).
 * @param {string} userId — must match the signed-in user (server enforces).
 */
export const fetchSpendingAnalytics = async (userId) => {
  const { data } = await api.get(`/analytics/spending/${encodeURIComponent(userId)}`)
  return data
}

export const fetchCategorySummary = async () => {
  const { data } = await api.get('/analytics/category-summary')
  return data
}

export const fetchCategoryChart = async () => {
  const { data } = await api.get('/analytics/category-chart')
  return data
}

export const fetchMonthlyComparison = async () => {
  const { data } = await api.get('/analytics/monthly-comparison')
  return data
}

export const fetchTagInsights = async () => {
  const { data } = await api.get('/analytics/tag-insights')
  return data
}

export const fetchAiInsights = async () => {
  const { data } = await api.get('/analytics/ai-insights')
  return data
}
