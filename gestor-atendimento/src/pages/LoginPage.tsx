import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

type LoginLocationState = {
  from?: {
    pathname?: string
  }
}

export default function LoginPage() {
  const { session, signIn } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const from = (location.state as LoginLocationState | null)?.from?.pathname
  const destination = from && from !== '/login' ? from : '/atendimentos'

  if (session) return <Navigate to={destination} replace />

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const signInError = await signIn(email.trim(), password)
      if (signInError) {
        setError(signInError)
        return
      }
      navigate(destination, { replace: true })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="login-page">
      <section aria-labelledby="login-title" className="login-card">
        <div aria-label="Pedpharma" className="login-brand">
          <span className="brand-mark">R</span>
          <span>Pedpharma<span className="brand-dot">.</span></span>
        </div>
        <p className="eyebrow">PAINEL DE ATENDIMENTO</p>
        <h1 id="login-title">Acesse sua conta</h1>
        <p className="login-description">Entre com seu e-mail e senha para continuar.</p>

        <form className="login-form" onSubmit={handleSubmit}>
          <label className="login-field" htmlFor="login-email">
            <span>E-mail</span>
            <input
              autoComplete="username"
              autoFocus
              id="login-email"
              onChange={(event) => setEmail(event.target.value)}
              required
              type="email"
              value={email}
            />
          </label>
          <label className="login-field" htmlFor="login-password">
            <span>Senha</span>
            <input
              autoComplete="current-password"
              id="login-password"
              onChange={(event) => setPassword(event.target.value)}
              required
              type="password"
              value={password}
            />
          </label>

          {error && <p className="login-error" role="alert">{error}</p>}

          <button className="primary-button login-submit" disabled={submitting} type="submit">
            {submitting ? 'Entrando…' : 'Entrar'}
          </button>
        </form>
        
      </section>
      <p className="login-watermark">
              Desenvolvido por Bruno Neto e Ribamar
      </p>
    </main>
  )
}
