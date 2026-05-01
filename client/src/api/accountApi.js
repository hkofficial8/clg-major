import api from './client'

export const createAccount = async (data) => {
  const response = await api.post('/accounts', data)
  return response.data
}

export const fetchAccounts = async () => {
  const response = await api.get('/accounts')
  return response.data
}

export const updateAccount = async (id, data) => {
  const response = await api.put(`/accounts/${id}`, data)
  return response.data
}

export const deleteAccount = async (id) => {
  const response = await api.delete(`/accounts/${id}`)
  return response.data
}

export const fetchOnboardingStatus = async () => {
  const response = await api.get('/accounts/onboarding-status')
  return response.data
}

