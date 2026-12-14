import { useState, useEffect, useCallback } from 'react'
import { Plus, Scissors, AlertCircle, Inbox, Clock } from 'lucide-react'
import AdminLayout from '../../components/AdminLayout'
import SlideOver from '../../components/SlideOver'
import * as servicesApi from '../../api/services'

const money = (value) =>
  new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(value)

function ServiceForm({ service, onClose, onSaved }) {
  const [form, setForm] = useState({
    name: service?.name || '',
    description: service?.description || '',
    durationMinutes: service?.durationMinutes || 30,
    price: service?.price ?? 0,
    active: service?.active ?? true,
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      if (service) {
        await servicesApi.updateService(service._id, form)
      } else {
        await servicesApi.createService(form)
      }
      onSaved()
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Algo salio mal')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="space-y-1.5">
        <label className="text-xs font-medium text-fg-muted uppercase tracking-wider">Nombre</label>
        <input
          required
          value={form.name}
          onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          placeholder="Ej: Corte de pelo"
          autoFocus
          className="field"
        />
      </div>
      <div className="space-y-1.5">
        <label className="text-xs font-medium text-fg-muted uppercase tracking-wider">Descripción</label>
        <textarea
          value={form.description}
          onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
          placeholder="Opcional"
          rows={3}
          className="field-textarea"
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-fg-muted uppercase tracking-wider">Duración (min)</label>
          <input
            type="number" min={5} max={480} required
            value={form.durationMinutes}
            onChange={(e) => setForm((f) => ({ ...f, durationMinutes: Number(e.target.value) }))}
            className="field"
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-fg-muted uppercase tracking-wider">Precio</label>
          <input
            type="number" min={0} required
            value={form.price}
            onChange={(e) => setForm((f) => ({ ...f, price: Number(e.target.value) }))}
            className="field"
          />
        </div>
      </div>
      {service && (
        <label className="flex items-center gap-2 text-sm text-fg-muted">
          <input
            type="checkbox"
            checked={form.active}
            onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))}
            className="rounded border-border"
          />
          Visible en la página de reserva
        </label>
      )}
      {error && (
        <div className="flex items-start gap-2 text-sm text-danger bg-danger/10 border border-danger/30 rounded-lg px-3 py-2.5">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      <div className="flex gap-2 pt-2">
        <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancelar</button>
        <button type="submit" disabled={loading} className="btn-primary flex-1">
          {loading ? 'Guardando' : service ? 'Guardar cambios' : 'Crear servicio'}
        </button>
      </div>
    </form>
  )
}

export default function Services() {
  const [services, setServices] = useState([])
  const [loading, setLoading] = useState(true)
  const [panel, setPanel] = useState(null)

  const fetchServices = useCallback(async () => {
    const { data } = await servicesApi.getAllServices()
    setServices(data)
    setLoading(false)
  }, [])

  useEffect(() => { fetchServices() }, [fetchServices])

  const handleDelete = async (e, id) => {
    e.stopPropagation()
    if (!confirm('¿Borrar este servicio? No se puede deshacer.')) return
    await servicesApi.deleteService(id)
    setServices((prev) => prev.filter((s) => s._id !== id))
  }

  return (
    <AdminLayout>
      <section className="mb-10 animate-slide-up">
        <p className="text-xs font-mono uppercase tracking-[0.18em] text-fg-dim mb-2.5">Catálogo</p>
        <div className="flex items-end justify-between gap-6 flex-wrap">
          <h1 className="font-serif italic font-normal text-[40px] leading-none tracking-tight text-fg">
            Servicios
          </h1>
          <button onClick={() => setPanel('create')} className="btn-primary">
            <Plus className="w-4 h-4" />
            Nuevo servicio
          </button>
        </div>
      </section>

      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-[148px] rounded-xl bg-bg-surface border border-border animate-pulse" />
          ))}
        </div>
      ) : services.length === 0 ? (
        <div className="flex flex-col items-center justify-center text-center py-20 border border-dashed border-border rounded-xl bg-bg-subtle">
          <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-bg-surface border border-border mb-5">
            <Inbox className="w-5 h-5 text-fg-muted" />
          </div>
          <p className="font-serif italic font-normal text-2xl text-fg leading-none">Sin servicios todavía.</p>
          <p className="text-sm text-fg-muted mt-3 max-w-sm">Cargá el primero para que aparezca en la página de reserva.</p>
          <button onClick={() => setPanel('create')} className="btn-primary mt-7">
            <Plus className="w-4 h-4" />
            Nuevo servicio
          </button>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((service) => (
            <article
              key={service._id}
              onClick={() => setPanel(service)}
              className="group relative bg-bg-subtle border border-border rounded-xl p-5 cursor-pointer hover:border-border-strong hover:bg-bg-surface transition-colors"
            >
              <div className="flex items-start justify-between mb-5">
                <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-bg-surface border border-border group-hover:border-accent/40 group-hover:text-accent transition-colors">
                  <Scissors className="w-4 h-4 text-fg-muted group-hover:text-accent transition-colors" />
                </div>
                <p className="font-mono text-sm text-fg">{money(service.price)}</p>
              </div>
              <h3 className="font-semibold text-fg leading-snug line-clamp-1 mb-1">{service.name}</h3>
              <p className="flex items-center gap-1.5 text-sm text-fg-muted">
                <Clock className="w-3.5 h-3.5" />
                {service.durationMinutes} min
              </p>
              <div className="flex items-center justify-between mt-5 pt-4 border-t border-border">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-fg-muted uppercase tracking-wider">
                  <span className={`w-1.5 h-1.5 rounded-full ${service.active ? 'bg-success' : 'bg-fg-dim'}`} />
                  {service.active ? 'Visible' : 'Oculto'}
                </span>
                <button
                  onClick={(e) => handleDelete(e, service._id)}
                  className="text-xs text-fg-muted hover:text-danger transition-colors opacity-0 group-hover:opacity-100"
                >
                  Borrar
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <SlideOver
        open={!!panel}
        onClose={() => setPanel(null)}
        title={panel === 'create' ? 'Nuevo servicio' : 'Editar servicio'}
        subtitle={panel === 'create' ? 'Definí duración y precio' : panel?.name}
      >
        {panel && (
          <ServiceForm
            service={panel === 'create' ? null : panel}
            onClose={() => setPanel(null)}
            onSaved={() => { setPanel(null); fetchServices() }}
          />
        )}
      </SlideOver>
    </AdminLayout>
  )
}
