import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import Booking from './pages/Booking'
import Login from './pages/admin/Login'
import Appointments from './pages/admin/Appointments'
import Services from './pages/admin/Services'
import BusinessHours from './pages/admin/BusinessHours'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<Booking />} />
          <Route path="/admin/login" element={<Login />} />
          <Route
            path="/admin"
            element={<ProtectedRoute><Appointments /></ProtectedRoute>}
          />
          <Route
            path="/admin/servicios"
            element={<ProtectedRoute><Services /></ProtectedRoute>}
          />
          <Route
            path="/admin/horarios"
            element={<ProtectedRoute><BusinessHours /></ProtectedRoute>}
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
