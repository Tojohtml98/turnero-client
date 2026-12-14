import { useState, useEffect } from 'react'
import { AlertCircle, CheckCircle2 } from 'lucide-react'
import AdminLayout from '../../components/AdminLayout'
import * as businessHoursApi from '../../api/businessHours'

const DAYS = [
  ['mon', 'Lunes'],
  ['tue', 'Martes'],
  ['wed', 'Miércoles'],
  ['thu', 'Jueves'],
  ['fri', 'Viernes'],
  ['sat', 'Sábado'],
  ['sun', 'Domingo'],
]

function DayRow({ dayKey, label, schedule, onChange }) {
  return (
    <div className="flex items-center gap-4 py-3 border-b border-border last:border-none flex-wrap">
      <label className="flex items-center gap-2 w-32 shrink-0 text-sm text-fg">
        <input
          type="checkbox"
          checked={!schedule.closed}
          onChange={(e) => onChange(dayKey, { ...schedule, closed: !e.target.checked })}
          className="rounded border-border"
        />
        {label}
      </label>
      {!schedule.closed ? (
        <div className="flex items-center gap-2">
          <input
            type="time"
            value={schedule.open}
            onChange={(e) => onChange(dayKey, { ...schedule, open: e.target.value })}
            className="field !h-9 !w-32"
          />
          <span className="text-fg-dim text-sm">a</span>
          <input
            type="time"
            value={schedule.close}
            onChange={(e) => onChange(dayKey, { ...schedule, close: e.target.value })}
            className="field !h-9 !w-32"
          />
        </div>
      ) : (
        <span className="text-sm text-fg-dim italic">Cerrado</span>
      )}
    </div>
  )
}

export default function BusinessHours() {
  const [hours, setHours] = useState(null)
  const [slotStepMinutes, setSlotStepMinutes] = useState(30)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    businessHoursApi.getBusinessHours().then(({ data }) => {
      setHours(data.hours)
      setSlotStepMinutes(data.slotStepMinutes)
      setLoading(false)
    })
  }, [])

  const handleDayChange = (dayKey, schedule) => {
    setHours((prev) => ({ ...prev, [dayKey]: schedule }))
    setSaved(false)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setError('')
    setSaving(true)
    setSaved(false)
    try {
      await businessHoursApi.updateBusinessHours({ hours, slotStepMinutes })
      setSaved(true)
    } catch (err) {
      setError(err.response?.data?.error?.message || 'No se pudo guardar')
    } finally {
      setSaving(false)
    }
  }

  return (
    <AdminLayout>
      <section className="mb-8 animate-slide-up">
        <p className="text-xs font-mono uppercase tracking-[0.18em] text-fg-dim mb-2.5">Configuración</p>
        <h1 className="font-serif italic font-normal text-[40px] leading-none tracking-tight text-fg">
          Horarios
        </h1>
        <p className="text-sm text-fg-muted mt-3">Definí cuándo atendés — esto define los turnos que ve el cliente.</p>
      </section>

      {loading ? (
        <div className="h-72 rounded-xl bg-bg-surface border border-border animate-pulse" />
      ) : (
        <form onSubmit={handleSave} className="max-w-xl">
          <div className="rounded-xl border border-border bg-bg-subtle px-5">
            {DAYS.map(([key, label]) => (
              <DayRow key={key} dayKey={key} label={label} schedule={hours[key]} onChange={handleDayChange} />
            ))}
          </div>

          <div className="flex items-center gap-3 mt-6">
            <label className="text-sm text-fg-muted">Cada cuántos minutos ofrecer un turno</label>
            <select
              value={slotStepMinutes}
              onChange={(e) => { setSlotStepMinutes(Number(e.target.value)); setSaved(false) }}
              className="field !w-auto"
            >
              {[15, 20, 30, 45, 60].map((m) => (
                <option key={m} value={m}>{m} min</option>
              ))}
            </select>
          </div>

          {error && (
            <div className="flex items-start gap-2 text-sm text-danger bg-danger/10 border border-danger/30 rounded-lg px-3 py-2.5 mt-5">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}
          {saved && (
            <div className="flex items-center gap-2 text-sm text-success bg-success/10 border border-success/30 rounded-lg px-3 py-2.5 mt-5">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Guardado.</span>
            </div>
          )}

          <button type="submit" disabled={saving} className="btn-primary mt-6">
            {saving ? 'Guardando' : 'Guardar horarios'}
          </button>
        </form>
      )}
    </AdminLayout>
  )
}
