import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useState } from 'react'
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

function RootRedirect() {
  const { ehAdmin } = useAuth()
  return <Navigate to={ehAdmin ? '/atendimentos' : '/dashboard'} replace />
}

function AtendimentosRoute() {
  const { ehAdmin } = useAuth()
  return ehAdmin ? <AtendimentosPage /> : <Navigate to="/dashboard" replace />
}

function AuthStatus() {
  const {
    session,
    loading,
    error,
    perfil,
    perfilLoading,
    perfilErro,
    retrySession,
    retryProfile,
    signOut,
  } = useAuth()
  const [signingOut, setSigningOut] = useState(false)
  const [signOutError, setSignOutError] = useState('')
  const [emailCopied, setEmailCopied] = useState(false)
  const [copyEmailError, setCopyEmailError] = useState('')
  const email = session?.user.email ?? ''

  async function sair() {
    setSigningOut(true)
    setSignOutError('')
    try {
      const message = await signOut()
      if (message) setSignOutError(message)
    } finally {
      setSigningOut(false)
    }
  }

  async function copiarEmail() {
    setCopyEmailError('')
    try {
      await navigator.clipboard.writeText(email)
      setEmailCopied(true)
    } catch {
      setCopyEmailError('Não foi possível copiar o e-mail. Copie-o manualmente.')
    }
  }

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

  if (session && perfilLoading) {
    return (
      <main className="auth-status-page">
        <p role="status">Carregando seu perfil…</p>
      </main>
    )
  }

  if (session && perfilErro) {
    return (
      <main className="auth-status-page">
        <section aria-labelledby="profile-error-title" className="auth-status-card">
          <h1 id="profile-error-title">Não foi possível carregar seu perfil</h1>
          <p role="alert">{perfilErro}</p>
          <button className="secondary-button" onClick={retryProfile} type="button">
            Tentar de novo
          </button>
        </section>
      </main>
    )
  }

  if (session && !perfil) {
    return (
      <main className="auth-status-page">
        <section aria-labelledby="profile-missing-title" className="auth-status-card">
          <h1 id="profile-missing-title">Acesso não liberado</h1>
          <p>Seu acesso ainda não foi liberado. Fale com o administrador do sistema.</p>
          <p>{email}</p>
          {copyEmailError && <p className="auth-inline-error" role="alert">{copyEmailError}</p>}
          <button
            className="secondary-button"
            disabled={!email}
            onClick={() => void copiarEmail()}
            type="button"
          >
            {emailCopied ? 'E-mail copiado' : 'Copiar meu e-mail'}
          </button>
          {signOutError && <p className="auth-inline-error" role="alert">{signOutError}</p>}
          <button
            className="secondary-button"
            disabled={signingOut}
            onClick={() => void sair()}
            type="button"
          >
            {signingOut ? 'Saindo…' : 'Sair'}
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
        <Route index element={<RootRedirect />} />
        <Route path="atendimentos" element={<AtendimentosRoute />} />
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
