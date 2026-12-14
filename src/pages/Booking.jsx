import { useState, useEffect, useCallback, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Clock, CheckCircle2, AlertCircle, ArrowRight } from 'lucide-react'
import * as servicesApi from '../api/services'
import * as appointmentsApi from '../api/appointments'
import * as businessHoursApi from '../api/businessHours'
import DemoBanner from '../components/DemoBanner'
import { BUSINESS, DEMO } from '../config'

const money = (value) =>
  new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(value)

const toISO = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

const DAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']

// Próximos 14 días, con el día de la semana en español: sin depender del
// formato de fecha del navegador (mm/dd en los que están en inglés).
const nextDays = (count = 14) => {
  const now = new Date()
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i)
    return {
      iso: toISO(d),
      key: DAY_KEYS[d.getDay()],
      weekday: i === 0 ? 'Hoy' : i === 1 ? 'Mañana' : d.toLocaleDateString('es-AR', { weekday: 'short' }).replace('.', ''),
      day: d.getDate(),
      month: d.toLocaleDateString('es-AR', { month: 'short' }).replace('.', ''),
    }
  })
}

function DayPicker({ days, value, onChange, closedKeys }) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-2 -mx-6 px-6 snap-x" role="listbox" aria-label="Elegí el día">
      {days.map((d) => {
        const closed = closedKeys.has(d.key)
        const selected = d.iso === value
        return (
          <button
            key={d.iso}
            type="button"
            role="option"
            aria-selected={selected}
            disabled={closed}
            onClick={() => onChange(d.iso)}
            className={`snap-start shrink-0 w-[62px] py-2.5 rounded-xl border text-center transition-colors ${
              selected
                ? 'border-accent bg-accent text-accent-fg'
                : closed
                  ? 'border-border/50 text-fg-dim/50 cursor-not-allowed'
                  : 'border-border bg-bg-subtle text-fg hover:border-border-strong'
            }`}
          >
            <span className="block text-[11px] uppercase tracking-wide opacity-80">{d.weekday}</span>
            <span className="block text-lg font-semibold leading-tight">{d.day}</span>
            <span className="block text-[11px] opacity-70">{closed ? 'cerrado' : d.month}</span>
          </button>
        )
      })}
    </div>
  )
}

function BrandHeader() {
  return (
    <header className="pt-8 pb-4 flex items-center justify-between">
      <div className="flex items-center gap-2.5">
        <div className="flex items-center justify-center w-7 h-7 rounded-md bg-accent">
          <div className="w-3 h-3 rounded-[3px] bg-bg" />
        </div>
        <div>
          <span className="block font-semibold tracking-tight text-fg text-[15px] leading-tight">{BUSINESS.name}</span>
          {BUSINESS.tagline && <span className="block text-xs text-fg-dim">{BUSINESS.tagline}</span>}
        </div>
      </div>
      <Link to="/admin/login" className="text-xs text-fg-dim hover:text-fg-muted transition-colors">
        Panel del negocio
      </Link>
    </header>
  )
}

function ServiceCard({ service, selected, onSelect }) {
  return (
    <button
      type="button"
      onClick={() => onSelect(service)}
      className={`w-full text-left p-4 rounded-xl border transition-colors ${
        selected
          ? 'border-accent/60 bg-accent/10'
          : 'border-border bg-bg-subtle hover:border-border-strong hover:bg-bg-surface'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-medium text-fg">{service.name}</p>
          {service.description && (
            <p className="text-sm text-fg-muted mt-0.5">{service.description}</p>
          )}
        </div>
        <p className="font-mono text-sm text-fg shrink-0">{money(service.price)}</p>
      </div>
      <p className="flex items-center gap-1.5 text-xs text-fg-dim mt-2.5">
        <Clock className="w-3.5 h-3.5" />
        {service.durationMinutes} min
      </p>
    </button>
  )
}

export default function Booking() {
  const [services, setServices] = useState([])
  const [loadingServices, setLoadingServices] = useState(true)
  const [selectedService, setSelectedService] = useState(null)
  const days = useMemo(() => nextDays(), [])
  const [closedKeys, setClosedKeys] = useState(new Set())
  const [date, setDate] = useState(days[0].iso)
  const [slots, setSlots] = useState([])
  const [loadingSlots, setLoadingSlots] = useState(false)
  const [selectedSlot, setSelectedSlot] = useState(null)
  const [form, setForm] = useState({ customerName: '', customerPhone: '', customerEmail: '' })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [confirmed, setConfirmed] = useState(null)

  useEffect(() => {
    servicesApi.getPublicServices()
      .then(({ data }) => setServices(data))
      .catch(() => setError('No se pudieron cargar los servicios.'))
      .finally(() => setLoadingServices(false))
    businessHoursApi.getBusinessHours()
      .then(({ data }) => {
        const closed = new Set(Object.entries(data.hours).filter(([, h]) => h.closed).map(([k]) => k))
        setClosedKeys(closed)
        // si hoy está cerrado, arrancar en el primer día abierto
        setDate((current) => {
          const day = days.find((d) => d.iso === current)
          return day && closed.has(day.key) ? (days.find((d) => !closed.has(d.key))?.iso ?? current) : current
        })
      })
      .catch(() => {})
  }, [days])

  const fetchSlots = useCallback(async () => {
    if (!selectedService) return
    setLoadingSlots(true)
    setSelectedSlot(null)
    try {
      const { data } = await appointmentsApi.getAvailability(selectedService._id, date)
      setSlots(data.slots)
    } catch {
      setSlots([])
    } finally {
      setLoadingSlots(false)
    }
  }, [selectedService, date])

  useEffect(() => { fetchSlots() }, [fetchSlots])

  const handleSelectService = (service) => {
    setSelectedService(service)
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const { data } = await appointmentsApi.bookAppointment({
        serviceId: selectedService._id,
        date,
        time: selectedSlot,
        ...form,
      })
      setConfirmed(data)
    } catch (err) {
      const message = err.response?.data?.error?.message || 'No se pudo reservar el turno.'
      setError(message)
      if (err.response?.status === 409) fetchSlots()
    } finally {
      setSubmitting(false)
    }
  }

  const resetForm = () => {
    setConfirmed(null)
    setSelectedService(null)
    setSelectedSlot(null)
    setForm({ customerName: '', customerPhone: '', customerEmail: '' })
  }

  if (confirmed) {
    return (
      <div className="min-h-screen bg-bg flex flex-col">
        <DemoBanner />
        <div className="max-w-lg w-full mx-auto px-6">
          <BrandHeader />
        </div>
        <main className="flex-1 flex items-center justify-center px-6">
          <div className="w-full max-w-md text-center animate-fade-in">
            <div className="flex items-center justify-center w-14 h-14 rounded-full bg-success/10 border border-success/30 mx-auto mb-6">
              <CheckCircle2 className="w-7 h-7 text-success" />
            </div>
            <h1 className="font-serif italic text-[28px] text-fg leading-tight">Turno confirmado.</h1>
            <p className="text-sm text-fg-muted mt-3">
              {confirmed.serviceName} &middot;{' '}
              {new Date(confirmed.startAt).toLocaleString('es-AR', {
                weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
              })}
            </p>
            {confirmed.customerEmail && (
              <p className="text-xs text-fg-dim mt-2">Te mandamos la confirmación a {confirmed.customerEmail}.</p>
            )}
            {DEMO && (
              <p className="text-xs text-fg-muted mt-4 max-w-xs mx-auto">
                Del otro lado, el turno ya le aparece al negocio en su panel.{' '}
                <Link to="/admin/login" className="underline underline-offset-2 text-fg">Miralo vos</Link>.
              </p>
            )}
            <button onClick={resetForm} className="btn-secondary mt-8">
              Reservar otro turno
            </button>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-bg">
      <DemoBanner />
      <div className="max-w-lg mx-auto pb-16 px-6">
        <BrandHeader />

        <section className="mb-8 animate-slide-up">
          <h1 className="font-serif italic font-normal text-[32px] leading-none tracking-tight text-fg">
            Reservá tu turno.
          </h1>
          <p className="text-sm text-fg-muted mt-3">Elegí el servicio, el día y el horario que te quede cómodo.</p>
        </section>

        <section className="mb-8">
          <p className="text-xs font-medium text-fg-muted uppercase tracking-wider mb-3">1. Servicio</p>
          {loadingServices ? (
            <div className="space-y-2">
              {Array.from({ length: 2 }).map((_, i) => (
                <div key={i} className="h-[76px] rounded-xl bg-bg-surface border border-border animate-pulse" />
              ))}
            </div>
          ) : services.length === 0 ? (
            <p className="text-sm text-fg-dim italic">Todavía no hay servicios cargados.</p>
          ) : (
            <div className="space-y-2">
              {services.map((service) => (
                <ServiceCard
                  key={service._id}
                  service={service}
                  selected={selectedService?._id === service._id}
                  onSelect={handleSelectService}
                />
              ))}
            </div>
          )}
        </section>

        {selectedService && (
          <section className="mb-8 animate-slide-up">
            <p className="text-xs font-medium text-fg-muted uppercase tracking-wider mb-3">2. Día y horario</p>
            <div className="mb-4">
              <DayPicker days={days} value={date} onChange={setDate} closedKeys={closedKeys} />
            </div>

            {loadingSlots ? (
              <div className="grid grid-cols-4 gap-2">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="h-9 rounded-lg bg-bg-surface border border-border animate-pulse" />
                ))}
              </div>
            ) : slots.length === 0 ? (
              <p className="text-sm text-fg-dim italic">No quedan horarios libres ese día. Probá con otro.</p>
            ) : (
              <div className="grid grid-cols-4 gap-2">
                {slots.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setSelectedSlot(slot)}
                    className={`h-9 rounded-lg text-sm font-mono transition-colors ${
                      selectedSlot === slot
                        ? 'bg-accent text-accent-fg'
                        : 'bg-bg-surface border border-border text-fg hover:border-border-strong'
                    }`}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            )}
          </section>
        )}

        {selectedSlot && (
          <section className="animate-slide-up">
            <p className="text-xs font-medium text-fg-muted uppercase tracking-wider mb-3">3. Tus datos</p>
            <form onSubmit={handleSubmit} className="space-y-3">
              <input
                required
                autoComplete="name"
                placeholder="Nombre y apellido"
                value={form.customerName}
                onChange={(e) => setForm((f) => ({ ...f, customerName: e.target.value }))}
                className="field"
              />
              <input
                required
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="Teléfono (WhatsApp)"
                value={form.customerPhone}
                onChange={(e) => setForm((f) => ({ ...f, customerPhone: e.target.value }))}
                className="field"
              />
              <input
                type="email"
                placeholder="Email (opcional, para la confirmación)"
                value={form.customerEmail}
                onChange={(e) => setForm((f) => ({ ...f, customerEmail: e.target.value }))}
                className="field"
              />

              {error && (
                <div className="flex items-start gap-2 text-sm text-danger bg-danger/10 border border-danger/30 rounded-lg px-3 py-2.5">
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <button type="submit" disabled={submitting} className="group w-full h-10 inline-flex items-center justify-center gap-2 text-sm font-medium rounded-lg bg-accent text-accent-fg hover:bg-accent-hover disabled:opacity-50 transition-colors">
                <span>{submitting ? 'Reservando' : `Confirmar turno a las ${selectedSlot}`}</span>
                {!submitting && <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />}
              </button>
            </form>
          </section>
        )}
      </div>
    </div>
  )
}
