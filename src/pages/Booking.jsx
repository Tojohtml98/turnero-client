import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { Clock, CalendarDays, CheckCircle2, AlertCircle, ArrowRight } from 'lucide-react'
import * as servicesApi from '../api/services'
import * as appointmentsApi from '../api/appointments'

const money = (value) =>
  new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(value)

const todayISO = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function BrandHeader() {
  return (
    <header className="pt-8 pb-4 flex items-center justify-between">
      <div className="flex items-center gap-2.5">
        <div className="flex items-center justify-center w-7 h-7 rounded-md bg-accent">
          <div className="w-3 h-3 rounded-[3px] bg-bg" />
        </div>
        <span className="font-semibold tracking-tight text-fg text-[15px]">turnero</span>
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
  const [date, setDate] = useState(todayISO())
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
  }, [])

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
      <div className="min-h-screen bg-bg flex flex-col px-6">
        <div className="max-w-lg w-full mx-auto">
          <BrandHeader />
        </div>
        <main className="flex-1 flex items-center justify-center">
          <div className="w-full max-w-md text-center animate-fade-in">
            <div className="flex items-center justify-center w-14 h-14 rounded-full bg-success/10 border border-success/30 mx-auto mb-6">
              <CheckCircle2 className="w-7 h-7 text-success" />
            </div>
            <h1 className="font-serif italic text-[28px] text-fg leading-tight">Turno confirmado.</h1>
            <p className="text-sm text-fg-muted mt-3">
              {confirmed.serviceName} &middot;{' '}
              {new Date(confirmed.startAt).toLocaleString('es-AR', {
                weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit',
              })}
            </p>
            {confirmed.customerEmail && (
              <p className="text-xs text-fg-dim mt-2">Te mandamos la confirmacion a {confirmed.customerEmail}.</p>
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
    <div className="min-h-screen bg-bg px-6">
      <div className="max-w-lg mx-auto pb-16">
        <BrandHeader />

        <section className="mb-8 animate-slide-up">
          <h1 className="font-serif italic font-normal text-[32px] leading-none tracking-tight text-fg">
            Reservá tu turno.
          </h1>
          <p className="text-sm text-fg-muted mt-3">Elegi el servicio, el dia y el horario que te quede comodo.</p>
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
            <p className="text-sm text-fg-dim italic">Todavia no hay servicios cargados.</p>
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
            <p className="text-xs font-medium text-fg-muted uppercase tracking-wider mb-3">2. Dia y horario</p>
            <div className="flex items-center gap-2 mb-4">
              <CalendarDays className="w-4 h-4 text-fg-dim shrink-0" />
              <input
                type="date"
                min={todayISO()}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="field"
              />
            </div>

            {loadingSlots ? (
              <div className="grid grid-cols-4 gap-2">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="h-9 rounded-lg bg-bg-surface border border-border animate-pulse" />
                ))}
              </div>
            ) : slots.length === 0 ? (
              <p className="text-sm text-fg-dim italic">No hay horarios libres ese dia. Probá con otra fecha.</p>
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
                placeholder="Nombre y apellido"
                value={form.customerName}
                onChange={(e) => setForm((f) => ({ ...f, customerName: e.target.value }))}
                className="field"
              />
              <input
                required
                placeholder="Telefono"
                value={form.customerPhone}
                onChange={(e) => setForm((f) => ({ ...f, customerPhone: e.target.value }))}
                className="field"
              />
              <input
                type="email"
                placeholder="Email (opcional, para la confirmacion)"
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
