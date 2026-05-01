import api from './client'

export const fetchBills = async (params = {}) => {
  const response = await api.get('/bills', { params })
  return response.data
}

export const createBill = async (body) => {
  const response = await api.post('/bills', body)
  return response.data
}

export const updateBill = async (id, body) => {
  const response = await api.put(`/bills/${id}`, body)
  return response.data
}

export const updateBillStatus = async (id, status) => {
  const response = await api.put(`/bills/${id}/status`, { status })
  return response.data
}

export const payBill = async (id, body = {}) => {
  const response = await api.post(`/bills/${id}/pay`, body)
  return response.data
}

export const fetchCalendar = async (month) => {
  const response = await api.get('/bills/calendar', { params: { month } })
  return response.data
}

export const fetchBillLogs = async (id) => {
  const response = await api.get(`/bills/${id}/logs`)
  return response.data
}
