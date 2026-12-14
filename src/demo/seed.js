// Datos de ejemplo de un negocio ficticio. Los turnos se arman relativos a "hoy"
// para que el panel siempre se vea con movimiento, sin importar cuándo se abra.
import { combineDateAndTime, toLocalISO, DAY_KEYS } from './slots.js'

export const SEED_VERSION = 1

const SERVICES = [
  { _id: 'svc-corte', name: 'Corte de pelo', description: 'Lavado, corte y peinado.', durationMinutes: 30, price: 12000, active: true },
  { _id: 'svc-corte-barba', name: 'Corte + barba', description: 'Corte completo y perfilado de barba con navaja.', durationMinutes: 45, price: 16000, active: true },
  { _id: 'svc-barba', name: 'Perfilado de barba', description: 'Toalla caliente, navaja y aceite.', durationMinutes: 20, price: 8000, active: true },
  { _id: 'svc-color', name: 'Color', description: 'Tintura completa o reflejos. Incluye lavado.', durationMinutes: 90, price: 35000, active: true },
  { _id: 'svc-brushing', name: 'Brushing', description: 'Lavado y brushing.', durationMinutes: 30, price: 10000, active: true },
]

const HOURS = {
  mon: { open: '09:00', close: '20:00', closed: false },
  tue: { open: '09:00', close: '20:00', closed: false },
  wed: { open: '09:00', close: '20:00', closed: false },
  thu: { open: '09:00', close: '20:00', closed: false },
  fri: { open: '09:00', close: '20:00', closed: false },
  sat: { open: '09:00', close: '14:00', closed: false },
  sun: { open: '09:00', close: '13:00', closed: true },
}

const CUSTOMERS = [
  ['Lucía Fernández', '2494 51-2290'], ['Martín Gómez', '2494 63-1184'], ['Sofía Ramírez', '2494 40-7721'],
  ['Joaquín Pereyra', '2494 58-3307'], ['Valentina Sosa', '2494 47-9012'], ['Nicolás Álvarez', '2494 66-2045'],
  ['Camila Torres', '2494 52-8813'], ['Tomás Benítez', '2494 61-4470'], ['Agustina Ruiz', '2494 49-1536'],
]

// Patrón fijo por día: [hora, servicio]. Determinista para que los tests no dependan del azar.
const DAY_PATTERNS = [
  [['09:30', 'svc-corte'], ['11:00', 'svc-color'], ['16:00', 'svc-corte-barba'], ['18:30', 'svc-barba']],
  [['10:00', 'svc-corte-barba'], ['12:00', 'svc-brushing'], ['17:30', 'svc-corte']],
  [['09:00', 'svc-barba'], ['15:00', 'svc-color'], ['19:00', 'svc-corte']],
]

export function createSeed(now = new Date()) {
  const appointments = []
  let n = 0
  for (let offset = -2; offset <= 9; offset++) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset)
    const schedule = HOURS[DAY_KEYS[day.getDay()]]
    if (schedule.closed) continue
    for (const [time, serviceId] of DAY_PATTERNS[(offset + 2) % DAY_PATTERNS.length]) {
      if (time >= schedule.close) continue
      const service = SERVICES.find((s) => s._id === serviceId)
      const start = combineDateAndTime(day, time)
      const end = new Date(start.getTime() + service.durationMinutes * 60_000)
      const [customerName, customerPhone] = CUSTOMERS[n % CUSTOMERS.length]
      appointments.push({
        _id: `apt-${++n}`,
        serviceId,
        serviceName: service.name,
        startAt: toLocalISO(start),
        endAt: toLocalISO(end),
        customerName,
        customerPhone,
        customerEmail: '',
        status: start < now ? (n % 4 === 0 ? 'no-show' : 'completed') : 'confirmed',
      })
    }
  }
  return {
    version: SEED_VERSION,
    services: SERVICES.map((s) => ({ ...s })),
    businessHours: { hours: structuredClone(HOURS), slotStepMinutes: 30 },
    appointments,
  }
}
