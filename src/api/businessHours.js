import api from './client'

// Publico
export const getBusinessHours = () => api.get('/business-hours')

// Admin
export const updateBusinessHours = (data) => api.put('/admin/business-hours', data)
