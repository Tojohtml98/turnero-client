import axios from 'axios'
import { DEMO } from '../config'
import { createDemoBackend, createDemoAdapter } from '../demo/adapter'

const BASE_URL = import.meta.env.VITE_API_URL || '/api'

const api = axios.create({ baseURL: BASE_URL })

// Modo demo: misma API, pero respondida en el navegador (sin backend que despertar).
export const demoBackend = DEMO ? createDemoBackend({ storage: window.localStorage }) : null
if (DEMO) api.defaults.adapter = createDemoAdapter(demoBackend)

api.interceptors.request.use(config => {
  const token = localStorage.getItem('accessToken')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Queue de requests que fallaron por 401 mientras se refresca el token
let isRefreshing = false
let failedQueue = []

const processQueue = (error, token = null) => {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) reject(error)
    else resolve(token)
  })
  failedQueue = []
}

api.interceptors.response.use(
  res => res,
  async error => {
    const original = error.config

    if (error.response?.status !== 401 || original._retry) {
      return Promise.reject(error)
    }

    // El login del admin usa este mismo cliente: un 401 ahi es "credenciales
    // invalidas", no "sesion vencida" — no intentar refrescar ni redirigir.
    if (original.url?.includes('/auth/login')) {
      return Promise.reject(error)
    }

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        failedQueue.push({ resolve, reject })
      }).then(token => {
        original.headers.Authorization = `Bearer ${token}`
        return api(original)
      })
    }

    original._retry = true
    isRefreshing = true
    const refreshToken = localStorage.getItem('refreshToken')

    if (!refreshToken) {
      isRefreshing = false
      localStorage.clear()
      window.location.href = '/admin/login'
      return Promise.reject(error)
    }

    try {
      const { data } = await axios.post(`${BASE_URL}/auth/refresh`, { refreshToken })
      localStorage.setItem('accessToken', data.accessToken)
      localStorage.setItem('refreshToken', data.refreshToken)
      processQueue(null, data.accessToken)
      original.headers.Authorization = `Bearer ${data.accessToken}`
      return api(original)
    } catch (err) {
      processQueue(err, null)
      localStorage.clear()
      window.location.href = '/admin/login'
      return Promise.reject(err)
    } finally {
      isRefreshing = false
    }
  }
)

export default api
