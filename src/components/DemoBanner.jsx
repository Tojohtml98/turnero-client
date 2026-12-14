import { DEMO, SALES_URL } from '../config'

// Franja fija arriba en modo demo: aclara que es un ejemplo y lleva a la web de servicios.
export default function DemoBanner() {
  if (!DEMO) return null
  return (
    <div className="bg-accent text-accent-fg text-[13px] leading-snug px-4 py-2 text-center">
      <span className="font-medium">Demo:</span> así reservan tus clientes.{' '}
      <a href={SALES_URL} target="_blank" rel="noopener" className="underline underline-offset-2 font-semibold">
        Quiero uno para mi negocio
      </a>
    </div>
  )
}
