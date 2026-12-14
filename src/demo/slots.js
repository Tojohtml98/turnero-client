// Espejo en JS de turnero-api/src/lib/slots.ts: misma regla de horarios libres,
// para que la demo se comporte igual que el backend real.

export const combineDateAndTime = (date, time) => {
  const [hours, minutes] = time.split(':').map(Number)
  const combined = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  combined.setHours(hours, minutes, 0, 0)
  return combined
}

const overlaps = (aStart, aEnd, bStart, bEnd) => aStart < bEnd && aEnd > bStart

export const getAvailableSlots = ({ date, daySchedule, durationMinutes, slotStepMinutes, busy, now = new Date() }) => {
  if (!daySchedule || daySchedule.closed) return []
  if (durationMinutes <= 0 || slotStepMinutes <= 0) return []

  const openAt = combineDateAndTime(date, daySchedule.open)
  const closeAt = combineDateAndTime(date, daySchedule.close)
  if (openAt >= closeAt) return []

  const slots = []
  const durationMs = durationMinutes * 60_000
  const stepMs = slotStepMinutes * 60_000

  for (let start = openAt.getTime(); start + durationMs <= closeAt.getTime(); start += stepMs) {
    const slotStart = new Date(start)
    const slotEnd = new Date(start + durationMs)
    if (slotStart < now) continue
    if (busy.some((b) => overlaps(slotStart, slotEnd, b.start, b.end))) continue
    slots.push(slotStart)
  }
  return slots
}

export const formatTime = (date) =>
  `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`

export const toISODate = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

export const parseISODate = (iso) => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

// ISO con el offset local ("2026-12-15T10:00:00-03:00"): new Date() lo entiende
// y el panel puede leer fecha y hora locales con slice(0, 10) / slice(11, 16).
export const toLocalISO = (date) => {
  const off = -date.getTimezoneOffset()
  const sign = off >= 0 ? '+' : '-'
  const abs = Math.abs(off)
  const tz = `${sign}${String(Math.floor(abs / 60)).padStart(2, '0')}:${String(abs % 60).padStart(2, '0')}`
  return `${toISODate(date)}T${formatTime(date)}:00${tz}`
}

export const DAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']
