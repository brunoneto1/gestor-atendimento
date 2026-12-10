import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import AppLayout from './components/AppLayout'
import { AuthProvider, useAuth } from './context/AuthContext'
import { AtendimentosProvider } from './context/AtendimentosContext'
import AtendimentosPage from './pages/AtendimentosPage'
import DashboardPage from './pages/DashboardPage'
import LoginPage from './pages/LoginPage'

function AuthenticatedLayout() {
  const { session } = useAuth()
  const location = useLocation()

  if (!session) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  return (
    <AtendimentosProvider>
      <AppLayout />
    </AtendimentosProvider>
  )
}

function AuthStatus() {
  const { loading, error, retrySession } = useAuth()

  if (loading) {
    return (
      <main className="auth-status-page">
        <p role="status">Verificando sessão…</p>
      </main>
    )
  }

  if (error) {
    return (
      <main className="auth-status-page">
        <section aria-labelledby="session-error-title" className="auth-status-card">
          <h1 id="session-error-title">Não foi possível confirmar sua sessão</h1>
          <p role="alert">{error}</p>
          <button className="secondary-button" onClick={() => void retrySession()} type="button">
            Tentar novamente
          </button>
        </section>
      </main>
    )
  }

  return <AppRoutes />
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<AuthenticatedLayout />}>
        <Route index element={<Navigate to="/atendimentos" replace />} />
        <Route path="atendimentos" element={<AtendimentosPage />} />
        <Route path="dashboard" element={<DashboardPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AuthStatus />
    </AuthProvider>
  )
}
