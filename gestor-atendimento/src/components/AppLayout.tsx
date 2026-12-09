import { Link, NavLink, Outlet } from 'react-router-dom'
import '../App.css'

export default function AppLayout() {
  return (
    <main className="app-shell">
      <header className="topbar">
        <Link className="brand" to="/atendimentos" aria-label="Atende, início">
          <span className="brand-mark">R</span> <span>Pedpharma<span className="brand-dot">.</span></span>
        </Link>
        <div className="topbar-caption">PAINEL DE ATENDIMENTO</div>
        <div className="profile" aria-label="Perfil do usuário">
          <span className="profile-avatar">U</span>
          <span className="profile-name">Usuário</span>
        </div>
      </header>

      <div className="app-body">
        <aside className="sidebar">
          <p className="sidebar-label">MENU PRINCIPAL</p>
          <nav aria-label="Navegação principal" className="sidebar-nav">
            <NavLink className="nav-link" to="/atendimentos">
              <span aria-hidden="true" className="nav-icon">
                <svg viewBox="0 0 20 20" fill="none">
                  <rect x="3" y="4.5" width="14" height="13" rx="2" stroke="currentColor" strokeWidth="1.5" />
                  <path d="M6.5 2.8v3.4M13.5 2.8v3.4M3.5 8h13M10 10.5v3l2 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </span>
              Atendimentos
            </NavLink>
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
          <Outlet />
          <footer className="page-footer">Pedpharma <span>·</span> Gestão de Atendimentos</footer>
        </div>
      </div>
    </main>
  )
}
