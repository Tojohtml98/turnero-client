// Adaptador de axios para el modo demo: responde las mismas rutas que turnero-api,
// pero guarda todo en el navegador. Los componentes no se enteran del cambio:
// siguen llamando a src/api/* igual que con el backend real.
import { createSeed, SEED_VERSION } from './seed.js'
import { DEMO_LOGIN } from '../config.js'
import {
  getAvailableSlots, combineDateAndTime, formatTime, parseISODate, toLocalISO, DAY_KEYS,
} from './slots.js'

const STORAGE_KEY = 'turnero-demo'

export function createDemoBackend({ storage, now = () => new Date() } = {}) {
  const load = () => {
    try {
      const saved = JSON.parse(storage.getItem(STORAGE_KEY))
      if (saved?.version === SEED_VERSION) return saved
    } catch { /* dato corrupto: se vuelve a sembrar */ }
    const fresh = createSeed(now())
    storage.setItem(STORAGE_KEY, JSON.stringify(fresh))
    return fresh
  }
  const save = (db) => storage.setItem(STORAGE_KEY, JSON.stringify(db))

  const fail = (status, message) => {
    const err = new Error(message)
    err.status = status
    throw err
  }

  const busyFor = (db, date, ignoreId) =>
    db.appointments
      .filter((a) => a.status === 'confirmed' && a._id !== ignoreId && a.startAt.slice(0, 10) === date)
      .map((a) => ({ start: new Date(a.startAt), end: new Date(a.endAt) }))

  const slotsFor = (db, service, date, ignoreId) =>
    getAvailableSlots({
      date: parseISODate(date),
      daySchedule: db.businessHours.hours[DAY_KEYS[parseISODate(date).getDay()]],
      durationMinutes: service.durationMinutes,
      slotStepMinutes: db.businessHours.slotStepMinutes,
      busy: busyFor(db, date, ignoreId),
      now: now(),
    }).map(formatTime)

  const assertDate = (date) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) fail(400, 'Fecha inválida.')
  }

  const routes = [
    ['GET', /^\/services$/, (db) => db.services.filter((s) => s.active)],
    ['GET', /^\/business-hours$/, (db) => db.businessHours],

    ['GET', /^\/appointments\/availability$/, (db, { params }) => {
      const service = db.services.find((s) => s._id === params.serviceId && s.active)
      if (!service) fail(404, 'Servicio no encontrado.')
      assertDate(params.date)
      return { date: params.date, slots: slotsFor(db, service, params.date) }
    }],

    ['POST', /^\/appointments$/, (db, { body }) => {
      const service = db.services.find((s) => s._id === body.serviceId && s.active)
      if (!service) fail(404, 'Servicio no encontrado.')
      assertDate(body.date)
      if (!body.customerName?.trim() || !body.customerPhone?.trim()) fail(400, 'Completá nombre y teléfono.')
      if (!slotsFor(db, service, body.date).includes(body.time)) fail(409, 'Ese horario se acaba de ocupar. Elegí otro.')
      const start = combineDateAndTime(parseISODate(body.date), body.time)
      const appointment = {
        _id: `apt-${Date.now()}`,
        serviceId: service._id,
        serviceName: service.name,
        startAt: toLocalISO(start),
        endAt: toLocalISO(new Date(start.getTime() + service.durationMinutes * 60_000)),
        customerName: body.customerName.trim(),
        customerPhone: body.customerPhone.trim(),
        customerEmail: body.customerEmail?.trim() || '',
        status: 'confirmed',
      }
      db.appointments.push(appointment)
      save(db)
      return appointment
    }, 201],

    ['POST', /^\/auth\/login$/, (db, { body }) => {
      if (body.email?.trim().toLowerCase() !== DEMO_LOGIN.email || body.password !== DEMO_LOGIN.password) {
        fail(401, 'Email o contraseña incorrectos.')
      }
      return { accessToken: 'demo', refreshToken: 'demo', user: { name: 'Corte Norte', email: DEMO_LOGIN.email, role: 'admin' } }
    }],
    ['POST', /^\/auth\/logout$/, () => null, 204],

    ['GET', /^\/admin\/appointments$/, (db, { params }) =>
      db.appointments
        .filter((a) => (!params.from || a.startAt.slice(0, 10) >= params.from)
          && (!params.to || a.startAt.slice(0, 10) <= params.to)
          && (!params.status || a.status === params.status))
        .sort((a, b) => a.startAt.localeCompare(b.startAt))],

    ['PATCH', /^\/admin\/appointments\/([\w-]+)$/, (db, { body, match }) => {
      const appointment = db.appointments.find((a) => a._id === match[1])
      if (!appointment) fail(404, 'Turno no encontrado.')
      if (body.date && body.time) {
        const service = db.services.find((s) => s._id === appointment.serviceId)
        if (!slotsFor(db, service, body.date, appointment._id).includes(body.time)) fail(409, 'Ese horario no está libre.')
        const start = combineDateAndTime(parseISODate(body.date), body.time)
        appointment.startAt = toLocalISO(start)
        appointment.endAt = toLocalISO(new Date(start.getTime() + service.durationMinutes * 60_000))
      }
      if (body.status) {
        if (!['confirmed', 'cancelled', 'completed', 'no-show'].includes(body.status)) fail(400, 'Estado inválido.')
        appointment.status = body.status
      }
      save(db)
      return appointment
    }],

    ['GET', /^\/admin\/services$/, (db) => db.services],
    ['POST', /^\/admin\/services$/, (db, { body }) => {
      if (!body.name?.trim()) fail(400, 'El servicio necesita un nombre.')
      if (!(Number(body.durationMinutes) > 0)) fail(400, 'La duración tiene que ser mayor a 0.')
      const service = {
        _id: `svc-${Date.now()}`,
        name: body.name.trim(),
        description: body.description?.trim() || '',
        durationMinutes: Number(body.durationMinutes),
        price: Math.max(0, Number(body.price) || 0),
        active: body.active ?? true,
      }
      db.services.push(service)
      save(db)
      return service
    }, 201],
    ['PATCH', /^\/admin\/services\/([\w-]+)$/, (db, { body, match }) => {
      const service = db.services.find((s) => s._id === match[1])
      if (!service) fail(404, 'Servicio no encontrado.')
      Object.assign(service, {
        ...body,
        ...(body.durationMinutes !== undefined && { durationMinutes: Number(body.durationMinutes) }),
        ...(body.price !== undefined && { price: Number(body.price) }),
      })
      save(db)
      return service
    }],
    ['DELETE', /^\/admin\/services\/([\w-]+)$/, (db, { match }) => {
      db.services = db.services.filter((s) => s._id !== match[1])
      save(db)
      return null
    }, 204],

    ['PUT', /^\/admin\/business-hours$/, (db, { body }) => {
      db.businessHours = { hours: body.hours, slotStepMinutes: Number(body.slotStepMinutes) || 30 }
      save(db)
      return db.businessHours
    }],
  ]

  // Devuelve { status, data } o tira un error con .status, como haría la API.
  const handle = ({ method, path, params = {}, body = {} }) => {
    const db = load()
    for (const [m, pattern, handler, okStatus = 200] of routes) {
      if (m !== method) continue
      const match = path.match(pattern)
      if (match) return { status: okStatus, data: handler(db, { params, body, match }) }
    }
    fail(404, 'Ruta no encontrada.')
  }

  const reset = () => storage.removeItem(STORAGE_KEY)

  return { handle, reset }
}

// Adaptador real de axios: transforma la request, llama al backend en memoria
// y arma una respuesta o un error con la misma forma que el backend real.
export function createDemoAdapter(backend, { delayMs = 250 } = {}) {
  return async (config) => {
    await new Promise((r) => setTimeout(r, delayMs))
    const path = (config.url || '').replace(/^https?:\/\/[^/]+/, '').replace(/^\/api/, '').split('?')[0]
    const body = typeof config.data === 'string' ? JSON.parse(config.data || '{}') : config.data || {}
    const response = { headers: {}, config, request: {} }
    try {
      const { status, data } = backend.handle({ method: config.method.toUpperCase(), path, params: config.params || {}, body })
      return { ...response, status, statusText: 'OK', data }
    } catch (e) {
      const status = e.status || 500
      const err = new Error(e.message)
      err.config = config
      err.response = { ...response, status, statusText: 'Error', data: { error: { message: e.message } } }
      err.isAxiosError = true
      throw err
    }
  }
}
