import { describe, it, expect, beforeEach } from 'vitest'
import { createDemoBackend } from './adapter.js'
import { getAvailableSlots, combineDateAndTime, toLocalISO } from './slots.js'

// Storage en memoria: los tests no tocan el navegador.
const memoryStorage = () => {
  const m = new Map()
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }
}

// "Ahora" fijo: martes 15/12/2026 08:00, antes de abrir.
const NOW = new Date(2026, 11, 15, 8, 0)
const TUESDAY = '2026-12-15'
const SUNDAY = '2026-12-20'

let backend
const call = (method, path, extra = {}) => backend.handle({ method, path, ...extra })
const expectStatus = (fn, status) => {
  try { fn() } catch (e) { expect(e.status).toBe(status); return }
  throw new Error(`esperaba ${status} y no falló`)
}

beforeEach(() => {
  backend = createDemoBackend({ storage: memoryStorage(), now: () => NOW })
})

describe('slots (espejo de turnero-api)', () => {
  const day = { open: '09:00', close: '11:00', closed: false }

  it('arma horarios cada N minutos dentro del horario de atención', () => {
    const slots = getAvailableSlots({ date: NOW, daySchedule: day, durationMinutes: 30, slotStepMinutes: 30, busy: [], now: NOW })
    expect(slots.map((d) => d.getHours() * 100 + d.getMinutes())).toEqual([900, 930, 1000, 1030])
  })

  it('no ofrece horarios que se pisan con un turno ocupado', () => {
    const busy = [{ start: combineDateAndTime(NOW, '09:30'), end: combineDateAndTime(NOW, '10:00') }]
    const slots = getAvailableSlots({ date: NOW, daySchedule: day, durationMinutes: 60, slotStepMinutes: 30, busy, now: NOW })
    expect(slots.map((d) => d.getHours() * 100 + d.getMinutes())).toEqual([1000])
  })

  it('no ofrece horarios que ya pasaron', () => {
    const later = combineDateAndTime(NOW, '10:15')
    const slots = getAvailableSlots({ date: NOW, daySchedule: day, durationMinutes: 30, slotStepMinutes: 30, busy: [], now: later })
    expect(slots.map((d) => d.getHours() * 100 + d.getMinutes())).toEqual([1030])
  })

  it('un día cerrado no tiene horarios', () => {
    expect(getAvailableSlots({ date: NOW, daySchedule: { ...day, closed: true }, durationMinutes: 30, slotStepMinutes: 30, busy: [] })).toEqual([])
  })

  it('toLocalISO deja fecha y hora locales legibles con slice', () => {
    const iso = toLocalISO(combineDateAndTime(NOW, '10:30'))
    expect(iso.slice(0, 10)).toBe(TUESDAY)
    expect(iso.slice(11, 16)).toBe('10:30')
    expect(new Date(iso).getTime()).toBe(combineDateAndTime(NOW, '10:30').getTime())
  })
})

describe('backend demo', () => {
  it('lista solo los servicios activos al público', () => {
    call('PATCH', '/admin/services/svc-brushing', { body: { active: false } })
    const { data } = call('GET', '/services')
    expect(data.map((s) => s._id)).not.toContain('svc-brushing')
    expect(call('GET', '/admin/services').data.map((s) => s._id)).toContain('svc-brushing')
  })

  it('el domingo está cerrado: sin horarios', () => {
    expect(call('GET', '/appointments/availability', { params: { serviceId: 'svc-corte', date: SUNDAY } }).data.slots).toEqual([])
  })

  it('reservar ocupa el horario y no se puede reservar dos veces', () => {
    const { slots } = call('GET', '/appointments/availability', { params: { serviceId: 'svc-corte', date: TUESDAY } }).data
    const time = slots[0]
    const booking = { serviceId: 'svc-corte', date: TUESDAY, time, customerName: 'Ana', customerPhone: '2494 00-0000' }

    const { status, data } = call('POST', '/appointments', { body: booking })
    expect(status).toBe(201)
    expect(data.startAt.slice(11, 16)).toBe(time)
    expect(call('GET', '/appointments/availability', { params: { serviceId: 'svc-corte', date: TUESDAY } }).data.slots).not.toContain(time)
    expectStatus(() => call('POST', '/appointments', { body: booking }), 409)
  })

  it('pide nombre y teléfono', () => {
    const { slots } = call('GET', '/appointments/availability', { params: { serviceId: 'svc-corte', date: TUESDAY } }).data
    expectStatus(() => call('POST', '/appointments', { body: { serviceId: 'svc-corte', date: TUESDAY, time: slots[0], customerName: ' ', customerPhone: '' } }), 400)
  })

  it('cancelar un turno libera el horario', () => {
    const { data: list } = call('GET', '/admin/appointments', { params: { from: TUESDAY, to: TUESDAY, status: 'confirmed' } })
    const apt = list[0]
    const time = apt.startAt.slice(11, 16)
    const free = () => call('GET', '/appointments/availability', { params: { serviceId: apt.serviceId, date: TUESDAY } }).data.slots
    expect(free()).not.toContain(time)
    call('PATCH', `/admin/appointments/${apt._id}`, { body: { status: 'cancelled' } })
    expect(free()).toContain(time)
  })

  it('reprogramar a un horario ocupado devuelve 409', () => {
    const { data: list } = call('GET', '/admin/appointments', { params: { from: TUESDAY, to: TUESDAY, status: 'confirmed' } })
    const [a, b] = list
    expectStatus(() => call('PATCH', `/admin/appointments/${a._id}`, { body: { date: TUESDAY, time: b.startAt.slice(11, 16) } }), 409)
  })

  it('login: credenciales demo sí, cualquier otra no', () => {
    expect(call('POST', '/auth/login', { body: { email: 'demo@cortenorte.com', password: 'demo1234' } }).data.accessToken).toBeTruthy()
    expectStatus(() => call('POST', '/auth/login', { body: { email: 'demo@cortenorte.com', password: 'otra' } }), 401)
  })

  it('el panel arranca con turnos cargados alrededor de hoy', () => {
    const { data } = call('GET', '/admin/appointments', { params: { from: TUESDAY } })
    expect(data.length).toBeGreaterThan(5)
    expect(data.every((a, i) => i === 0 || data[i - 1].startAt <= a.startAt)).toBe(true)
  })
})
