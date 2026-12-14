# Turnero Client

> React frontend for the [Turnero API](https://github.com/Tojohtml98/turnero-api) — a public 4-step booking flow with live slot availability, plus a JWT-protected admin panel to run the business day to day.

[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)](https://vitejs.dev)
[![React Router](https://img.shields.io/badge/React%20Router-6-CA4245?logo=reactrouter&logoColor=white)](https://reactrouter.com)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-3-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)

### 🚀 Live demo

**https://turnos-demo-tandil.vercel.app** — a fictional barbershop in Tandil ("Corte Norte"). Book an appointment as a customer, then open *Panel del negocio* (credentials are pre-filled) and see it in the owner's agenda.

The demo runs in **demo mode** (`VITE_DEMO=1`): an axios adapter answers the same routes as [turnero-api](https://github.com/Tojohtml98/turnero-api) inside the browser, so it loads instantly and never waits for a sleeping free-tier backend. Point `VITE_API_URL` at the real API and leave `VITE_DEMO` unset to use the full stack.

## Screenshots

<!-- TODO: replace with real screenshots -->

| Public booking | Admin panel |
|---|---|
| _screenshot pending_ | _screenshot pending_ |

### Highlights

- 🧪 **Demo mode without forking the UI** — `src/demo/adapter.js` is a custom axios adapter. Components keep calling `src/api/*`; only the transport changes. The slot rules mirror `turnero-api/src/lib/slots.ts` and are covered by Vitest (`npm test`).
- 📅 **Locale-proof day picker** — the next 14 days as tappable chips with Spanish weekdays, closed days disabled. No `mm/dd/yyyy` surprises on English-language phones.

- 🗓️ **Live availability** — slots are fetched per service and per date from the API, never hardcoded. Change the date or the service and the grid refetches.
- 🔐 **Silent session refresh** — a single axios interceptor catches every `401`, refreshes the token once, and replays the queued requests. Concurrent calls that failed mid-refresh are retried, not dropped.
- 🚪 **Login is not a session expiry** — the interceptor deliberately skips `/auth/login`, so bad credentials surface as an error instead of triggering a refresh-and-redirect loop.
- 🧭 **Guarded admin routes** — `ProtectedRoute` gates everything under `/admin`; unknown paths redirect to the public booking page.
- 🧾 **No public sign-up** — the admin is seeded by the API. The client only exposes a login, matching the backend's single-owner model.

## Tech Stack

- **Framework:** React 18
- **Build tool:** Vite 5
- **Routing:** React Router 6
- **Styling:** Tailwind CSS 3 + PostCSS
- **HTTP:** axios (interceptors for auth + token refresh)
- **Icons:** lucide-react

## Architecture

```
src/
├── api/              # One module per API resource — all share the axios client
│   ├── client.js     # axios instance: Bearer injection + 401 refresh queue
│   ├── auth.js       # login / logout
│   ├── services.js   # public catalog + admin CRUD
│   ├── appointments.js # availability, booking, admin agenda
│   └── businessHours.js
├── context/
│   └── AuthContext.jsx  # user state + login/logout, persisted in localStorage
├── components/
│   ├── ProtectedRoute.jsx  # redirects to /admin/login when unauthenticated
│   ├── AdminLayout.jsx     # shared shell + nav for the admin section
│   └── SlideOver.jsx       # side panel used by the admin forms
└── pages/
    ├── Booking.jsx         # public flow (/)
    └── admin/
        ├── Login.jsx           # /admin/login
        ├── Appointments.jsx    # /admin
        ├── Services.jsx        # /admin/servicios
        └── BusinessHours.jsx   # /admin/horarios
```

## Features

### Public booking (`/`)

The flow is a single page with four sequential steps:

1. **Pick a service** — name, description and price, formatted as ARS
2. **Pick a date** — defaults to today
3. **Pick a slot** — availability is requested from the API for that service + date
4. **Leave contact details** — name and phone required, email optional (used for the confirmation mail)

On success the page swaps to a confirmation state with the booked slot.

### Admin panel

| Route | What it does |
|---|---|
| `/admin/login` | Email + password login (admin is seeded by the API) |
| `/admin` | Appointment agenda by date — move appointments between `confirmed` / `completed` / `cancelled` |
| `/admin/servicios` | Service CRUD — name, description, duration (`durationMin`) and price |
| `/admin/horarios` | Business hours per weekday |

All admin routes require a valid session and are wrapped in `ProtectedRoute`.

## Getting Started

### Prerequisites

- Node.js 18+
- A running [Turnero API](https://github.com/Tojohtml98/turnero-api) instance (default: `http://localhost:3001`)

### Local setup

```bash
# 1. Clone the repo
git clone https://github.com/Tojohtml98/turnero-client
cd turnero-client

# 2. Install dependencies
npm install

# 3. Configure environment
cp .env.example .env
# Edit .env if your API runs somewhere other than localhost:3001

# 4. Start the dev server
npm run dev
```

The app will be available at `http://localhost:5173`.

> In development you can leave `VITE_API_URL` unset — Vite proxies `/api` to
> `http://localhost:3001` (see `vite.config.js`), so the client talks to a local
> API out of the box.

### Seeding an admin

The client has no sign-up screen by design. Create the admin from the API repo:

```bash
cd ../turnero-api
npm run seed
```

Then log in at `http://localhost:5173/admin/login`.

### Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Start the Vite dev server with HMR |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the production build locally |

## Environment Variables

```env
# Base URL of the Turnero API, including the /api prefix.
# Optional in development (Vite proxies /api to localhost:3001).
# REQUIRED for production builds — set it in your host's env vars.
VITE_API_URL=http://localhost:3001/api
```

> ⚠️ `VITE_API_URL` is inlined at **build time**, not read at runtime. Set it in
> the hosting provider's environment before building, or the bundle will ship
> pointing at the wrong host.

## Deployment

`vercel.json` rewrites every path to `/` so client-side routing works on refresh.
Any static host works as long as it does the same SPA fallback.

Before deploying, set `VITE_API_URL` to the live API URL in the host's build
environment, and set `CORS_ORIGIN` on the API to this client's domain.

## Backend

The API that powers this client lives at [turnero-api](https://github.com/Tojohtml98/turnero-api) — TypeScript, Express, MongoDB, 167 tests.
