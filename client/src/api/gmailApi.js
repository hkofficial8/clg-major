import api from './client'

export const connectGmail = async (returnTo = '/settings') => {
  const response = await api.get('/gmail/connect', { params: { returnTo } })
  return response.data
}

export const fetchGmailStatus = async () => {
  const response = await api.get('/gmail/status')
  return response.data
}

export const disconnectGmail = async () => {
  const response = await api.post('/gmail/disconnect')
  return response.data
}

export const syncGmailNow = async () => {
  const response = await api.post('/gmail/sync-now')
  return response.data
}
