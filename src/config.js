// Configuración del negocio y del modo demo.
// VITE_DEMO=1 reemplaza la API real por un adaptador en el navegador (ver src/demo/).
export const DEMO = import.meta.env.VITE_DEMO === '1'

export const BUSINESS = {
  name: import.meta.env.VITE_BUSINESS_NAME || (DEMO ? 'Corte Norte' : 'turnero'),
  tagline: import.meta.env.VITE_BUSINESS_TAGLINE || (DEMO ? 'Peluquería y barbería · Tandil' : ''),
}

export const DEMO_LOGIN = { email: 'demo@cortenorte.com', password: 'demo1234' }

export const SALES_URL = 'https://tomasorella-web.vercel.app'
