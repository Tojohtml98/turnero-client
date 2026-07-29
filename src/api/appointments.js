import api from './client'

// Publico
export const getAvailability = (serviceId, date) =>
  api.get('/appointments/availability', { params: { serviceId, date } })
export const bookAppointment = (data) => api.post('/appointments', data)

// Admin
export const getAppointments = (params) => api.get('/admin/appointments', { params })
export const updateAppointment = (id, data) => api.patch(`/admin/appointments/${id}`, data)
