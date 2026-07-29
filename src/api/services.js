import api from './client'

// Publico
export const getPublicServices = () => api.get('/services')

// Admin
export const getAllServices = () => api.get('/admin/services')
export const createService = (data) => api.post('/admin/services', data)
export const updateService = (id, data) => api.patch(`/admin/services/${id}`, data)
export const deleteService = (id) => api.delete(`/admin/services/${id}`)
