import { useState, useEffect, useCallback } from 'react'
import { AlertCircle, Inbox, Pencil } from 'lucide-react'
import AdminLayout from '../../components/AdminLayout'
import SlideOver from '../../components/SlideOver'
import * as appointmentsApi from '../../api/appointments'

const STATUS_LABEL = {
  confirmed: 'Confirmado',
  cancelled: 'Cancelado',
  completed: 'Completado',
  'no-show': 'No vino',
}

const STATUS_DOT = {
  confirmed: 'bg-info',
  cancelled: 'bg-danger',
  completed: 'bg-success',
  'no-show': 'bg-fg-dim',
}

const todayISO = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const addDaysISO = (days) => {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function RescheduleForm({ appointment, onClose, onSaved }) {
  const [date, setDate] = useState(appointment.startAt.slice(0, 10))
  const [time, setTime] = useState(appointment.startAt.slice(11, 16))
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await appointmentsApi.updateAppointment(appointment._id, { date, time })
      onSaved()
    } catch (err) {
      setError(err.response?.data?.error?.message || 'No se pudo reprogramar')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="space-y-1.5">
        <label className="text-xs font-medium text-fg-muted uppercase tracking-wider">Nueva fecha</label>
        <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} className="field" />
      </div>
      <div className="space-y-1.5">
        <label className="text-xs font-medium text-fg-muted uppercase tracking-wider">Nuevo horario</label>
        <input type="time" required value={time} onChange={(e) => setTime(e.target.value)} className="field" />
      </div>
      {error && (
        <div className="flex items-start gap-2 text-sm text-danger bg-danger/10 border border-danger/30 rounded-lg px-3 py-2.5">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      <div className="flex gap-2 pt-2">
        <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancelar</button>
        <button type="submit" disabled={loading} className="btn-primary flex-1">
          {loading ? 'Guardando' : 'Reprogramar'}
        </button>
      </div>
    </form>
  )
}

export default function Appointments() {
  const [appointments, setAppointments] = useState([])
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState('')
  const [from, setFrom] = useState(todayISO())
  const [to, setTo] = useState(addDaysISO(30))
  const [reschedule, setReschedule] = useState(null)

  const fetchAppointments = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await appointmentsApi.getAppointments({
        from, to, ...(status && { status }),
      })
      setAppointments(data)
    } finally {
      setLoading(false)
    }
  }, [from, to, status])

  useEffect(() => { fetchAppointments() }, [fetchAppointments])

  const changeStatus = async (id, newStatus) => {
    await appointmentsApi.updateAppointment(id, { status: newStatus })
    fetchAppointments()
  }

  return (
    <AdminLayout>
      <section className="mb-8 animate-slide-up">
        <p className="text-xs font-mono uppercase tracking-[0.18em] text-fg-dim mb-2.5">Agenda</p>
        <div className="flex items-end justify-between gap-6 flex-wrap">
          <h1 className="font-serif italic font-normal text-[40px] leading-none tracking-tight text-fg">
            Turnos
          </h1>
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-2 mb-6">
        <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="field w-auto" />
        <span className="text-fg-dim text-sm">a</span>
        <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="field w-auto" />
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="field w-auto">
          <option value="">Todos los estados</option>
          {Object.entries(STATUS_LABEL).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-14 rounded-xl bg-bg-surface border border-border animate-pulse" />
          ))}
        </div>
      ) : appointments.length === 0 ? (
        <div className="flex flex-col items-center justify-center text-center py-20 border border-dashed border-border rounded-xl bg-bg-subtle">
          <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-bg-surface border border-border mb-5">
            <Inbox className="w-5 h-5 text-fg-muted" />
          </div>
          <p className="font-serif italic font-normal text-2xl text-fg leading-none">Nada por acá.</p>
          <p className="text-sm text-fg-muted mt-3 max-w-sm">No hay turnos en ese rango de fechas.</p>
        </div>
      ) : (
        <div className="border border-border rounded-xl overflow-hidden bg-bg-subtle divide-y divide-border">
          {appointments.map((a) => (
            <div key={a._id} className="flex items-center gap-4 px-5 py-4 flex-wrap">
              <div className="w-36 shrink-0">
                <p className="text-sm font-mono text-fg">
                  {new Date(a.startAt).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' })}
                  {' · '}
                  {new Date(a.startAt).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })}
                </p>
              </div>
              <div className="flex-1 min-w-[160px]">
                <p className="text-sm font-medium text-fg">{a.customerName}</p>
                <p className="text-xs text-fg-muted">{a.serviceName} &middot; {a.customerPhone}</p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-fg-muted uppercase tracking-wider">
                <span className={`w-1.5 h-1.5 rounded-full ${STATUS_DOT[a.status]}`} />
                {STATUS_LABEL[a.status]}
              </span>
              <div className="flex items-center gap-1.5">
                {a.status === 'confirmed' && (
                  <>
                    <button onClick={() => setReschedule(a)} className="btn-ghost !h-8 !px-2.5" title="Reprogramar">
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => changeStatus(a._id, 'completed')} className="btn-ghost !h-8 !px-2.5 text-xs">
                      Completar
                    </button>
                    <button onClick={() => changeStatus(a._id, 'no-show')} className="btn-ghost !h-8 !px-2.5 text-xs">
                      No vino
                    </button>
                    <button onClick={() => changeStatus(a._id, 'cancelled')} className="btn-ghost !h-8 !px-2.5 text-xs hover:text-danger">
                      Cancelar
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <SlideOver
        open={!!reschedule}
        onClose={() => setReschedule(null)}
        title="Reprogramar turno"
        subtitle={reschedule ? `${reschedule.customerName} · ${reschedule.serviceName}` : ''}
      >
        {reschedule && (
          <RescheduleForm
            appointment={reschedule}
            onClose={() => setReschedule(null)}
            onSaved={() => { setReschedule(null); fetchAppointments() }}
          />
        )}
      </SlideOver>
    </AdminLayout>
  )
}
