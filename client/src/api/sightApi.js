import api from './client'

export const fetchSightDashboard = async (userId) => {
  const { data } = await api.get(`/sight/dashboard/${encodeURIComponent(userId)}`)
  return data
}

export const fetchSightInsights = async (userId) => {
  const { data } = await api.get(`/sight/insights/${encodeURIComponent(userId)}`)
  return data
}
