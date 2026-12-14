import { Link, NavLink, useNavigate } from 'react-router-dom'
import { LogOut, CalendarCheck, Scissors, Clock } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import DemoBanner from './DemoBanner'
import { BUSINESS } from '../config'

function BrandMark() {
  return (
    <Link to="/admin" className="flex items-center gap-2.5 group">
      <div className="relative flex items-center justify-center w-7 h-7 rounded-md bg-accent">
        <div className="w-3 h-3 rounded-[3px] bg-bg ring-2 ring-bg group-hover:rotate-45 transition-transform duration-300" />
      </div>
      <span className="font-semibold tracking-tight text-fg text-[15px]">{BUSINESS.name}</span>
    </Link>
  )
}

const navItems = [
  { to: '/admin', label: 'Turnos', icon: CalendarCheck, end: true },
  { to: '/admin/servicios', label: 'Servicios', icon: Scissors },
  { to: '/admin/horarios', label: 'Horarios', icon: Clock },
]

function NavItem({ to, label, icon: Icon, end }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        `flex items-center gap-1.5 h-8 px-3 text-sm font-medium rounded-md transition-colors ${
          isActive ? 'bg-bg-surface text-fg' : 'text-fg-muted hover:text-fg hover:bg-bg-surface'
        }`
      }
    >
      <Icon className="w-3.5 h-3.5" />
      {label}
    </NavLink>
  )
}

export default function AdminLayout({ children }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await logout()
    navigate('/admin/login')
  }

  return (
    <div className="min-h-screen bg-bg">
      <DemoBanner />
      <header className="sticky top-0 z-30 bg-bg/80 backdrop-blur-md border-b border-border">
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between gap-6">
          <div className="flex items-center gap-6">
            <BrandMark />
            <nav className="hidden sm:flex items-center gap-1">
              {navItems.map((item) => (
                <NavItem key={item.to} {...item} />
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="hidden sm:inline text-xs text-fg-muted font-mono px-2.5 py-1 rounded-md bg-bg-surface border border-border">
              {user?.email}
            </span>
            <button
              onClick={handleLogout}
              className="flex items-center justify-center w-8 h-8 rounded-md text-fg-muted hover:text-fg hover:bg-bg-surface transition-colors"
              aria-label="Cerrar sesión"
              title="Cerrar sesión"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
        <nav className="sm:hidden flex items-center gap-1 px-6 pb-3">
          {navItems.map((item) => (
            <NavItem key={item.to} {...item} />
          ))}
        </nav>
      </header>
      <main className="max-w-6xl mx-auto px-6 py-10">
        {children}
      </main>
    </div>
  )
}
