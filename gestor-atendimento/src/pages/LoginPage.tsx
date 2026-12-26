import { useEffect, useState, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { GOOGLE_AUTH_DESTINATION_KEY, useAuth } from '../context/AuthContext'

type LoginLocationState = {
  from?: {
    pathname?: string
  }
}

function lerErroOAuth() {
  const searchParams = new URLSearchParams(window.location.search)
  const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''))
  const errorCode = searchParams.get('error_code') ?? hashParams.get('error_code')
  const authError = searchParams.get('error') ?? hashParams.get('error')
  const errorDescription = searchParams.get('error_description') ??
    hashParams.get('error_description')

  if (!errorCode && !authError && !errorDescription) return ''

  return errorCode === 'signup_disabled' ||
    errorCode === 'access_denied' ||
    authError === 'access_denied'
    ? 'Este e-mail não está autorizado. Peça ao administrador para liberar seu acesso.'
    : 'Não foi possível entrar com o Google. Tente novamente.'
}

export default function LoginPage() {
  const { session, signIn, signInWithGoogle } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(lerErroOAuth)
  const [submitting, setSubmitting] = useState(false)
  const [googleSubmitting, setGoogleSubmitting] = useState(false)
  const from = (location.state as LoginLocationState | null)?.from?.pathname
  const destination = from && from !== '/login' ? from : '/atendimentos'
  const busy = submitting || googleSubmitting

  useEffect(() => {
    if (lerErroOAuth()) {
      window.history.replaceState(window.history.state, '', window.location.pathname)
    }
  }, [])

  useEffect(() => {
    if (!session) return

    const pendingDestination = sessionStorage.getItem(GOOGLE_AUTH_DESTINATION_KEY)
    sessionStorage.removeItem(GOOGLE_AUTH_DESTINATION_KEY)
    const target = pendingDestination?.startsWith('/') && !pendingDestination.startsWith('//')
      ? pendingDestination
      : destination
    navigate(target, { replace: true })
  }, [destination, navigate, session])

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

  async function handleGoogleSignIn() {
    setError('')
    setGoogleSubmitting(true)
    const signInError = await signInWithGoogle(destination)
    if (signInError) {
      setError(signInError)
      setGoogleSubmitting(false)
    }
  }

  if (session) {
    return <p className="page-description" role="status">Concluindo login…</p>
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

        <button
          className="secondary-button google-signin-button"
          disabled={busy}
          onClick={() => void handleGoogleSignIn()}
          type="button"
        >
          <svg aria-hidden="true" className="google-logo" viewBox="0 0 48 48">
            <path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.6c3.9-3.6 6.1-8.8 6.1-15Z" />
            <path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.6-5.1c-1.8 1.2-4.1 2-6.9 2-5.3 0-9.8-3.6-11.4-8.5H5.8v5.3A20.4 20.4 0 0 0 24 44Z" />
            <path fill="#FBBC05" d="M12.6 27.5a12.2 12.2 0 0 1 0-7v-5.3H5.8a20.4 20.4 0 0 0 0 17.6l6.8-5.3Z" />
            <path fill="#EA4335" d="M24 12c3 0 5.7 1 7.8 3.1l5.8-5.8A19.4 19.4 0 0 0 24 4 20.4 20.4 0 0 0 5.8 15.2l6.8 5.3C14.2 15.6 18.7 12 24 12Z" />
          </svg>
          {googleSubmitting ? 'Redirecionando…' : 'Entrar com Google'}
        </button>

        <div aria-hidden="true" className="login-divider"><span>ou</span></div>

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

          <button className="primary-button login-submit" disabled={busy} type="submit">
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
