import { useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import '../App.css'

export default function AppLayout() {
  const { session, ehAdmin, signOut } = useAuth()
  const [signingOut, setSigningOut] = useState(false)
  const [signOutError, setSignOutError] = useState('')
  const metadata = session?.user.user_metadata
  const nomeCompleto = typeof metadata?.full_name === 'string'
    ? metadata.full_name
    : typeof metadata?.name === 'string'
      ? metadata.name
      : ''
  const avatarUrl = typeof metadata?.avatar_url === 'string'
    ? metadata.avatar_url
    : typeof metadata?.picture === 'string'
      ? metadata.picture
      : ''
  const mostrarPerfilGoogle = Boolean(nomeCompleto && avatarUrl)

  async function handleSignOut() {
    setSigningOut(true)
    setSignOutError('')
    try {
      const error = await signOut()
      if (error) setSignOutError(error)
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <Link className="brand" to={ehAdmin ? '/atendimentos' : '/dashboard'} aria-label="Atende, início">
          <span className="brand-mark">P</span> <span>Pedpharma<span className="brand-dot"></span></span>
        </Link>
        <div className="topbar-caption">PAINEL DE ATENDIMENTO</div>
        <div className="profile" aria-label="Perfil do usuário">
          {mostrarPerfilGoogle ? (
            <img
              alt={`Foto de ${nomeCompleto}`}
              className="profile-avatar profile-avatar-image"
              src={avatarUrl}
            />
          ) : (
            <span aria-hidden="true" className="profile-avatar">
              {session?.user.email?.[0]?.toLocaleUpperCase() ?? 'U'}
            </span>
          )}
          <span className="profile-name">
            {mostrarPerfilGoogle ? nomeCompleto : session?.user.email ?? 'Usuário'}
          </span>
          <button
            aria-label="Sair da conta"
            className="logout-button"
            disabled={signingOut}
            onClick={() => void handleSignOut()}
            type="button"
          >
            {signingOut ? 'Saindo…' : 'Sair'}
          </button>
        </div>
      </header>

      <div className="app-body">
        <aside className="sidebar">
          <p className="sidebar-label">MENU PRINCIPAL</p>
          <nav aria-label="Navegação principal" className="sidebar-nav">
            {ehAdmin && (
              <NavLink className="nav-link" to="/atendimentos">
                <span aria-hidden="true" className="nav-icon">
                  <svg viewBox="0 0 20 20" fill="none">
                    <rect x="3" y="4.5" width="14" height="13" rx="2" stroke="currentColor" strokeWidth="1.5" />
                    <path d="M6.5 2.8v3.4M13.5 2.8v3.4M3.5 8h13M10 10.5v3l2 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                </span>
                Atendimentos
              </NavLink>
            )}
            <NavLink className="nav-link" to="/dashboard">
              <span aria-hidden="true" className="nav-icon">
                <svg viewBox="0 0 20 20" fill="none">
                  <rect x="3" y="3" width="5.5" height="5.5" rx="1.2" stroke="currentColor" strokeWidth="1.5" />
                  <rect x="11.5" y="3" width="5.5" height="5.5" rx="1.2" stroke="currentColor" strokeWidth="1.5" />
                  <rect x="3" y="11.5" width="5.5" height="5.5" rx="1.2" stroke="currentColor" strokeWidth="1.5" />
                  <rect x="11.5" y="11.5" width="5.5" height="5.5" rx="1.2" stroke="currentColor" strokeWidth="1.5" />
                </svg>
              </span>
              Dashboard
            </NavLink>
          </nav>
        </aside>

        <div className="page-content">
          {signOutError && <p className="auth-inline-error" role="alert">{signOutError}</p>}
          <Outlet />
          <footer className="page-footer">Pedpharma <span>·</span> Gestão de Atendimentos</footer>
        </div>
      </div>
    </main>
  )
}
