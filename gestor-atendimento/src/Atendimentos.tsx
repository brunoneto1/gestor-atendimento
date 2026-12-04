import { useEffect, useState, type FormEvent } from 'react'
import './App.css'

type Atendimento = {
  id: number
  cliente: string
  telefone: string
  filial: string
  data: string
  horario: string
  motivo: string
  atendente: string
  venda: boolean
  valor: number
  pedido: string
  observacoes: string
}

type Route = '/atendimentos' | '/dashboard'

const motivos = [
  'Dúvida',
  'Venda',
  'Troca ou devolução',
  'Cancelamento',
  'Reclamação',
  'Outro',
  'teste',
]

function localDateTime() {
  const now = new Date()
  const date = new Date(now.getTime() - now.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16)

  return { data: date.slice(0, 10), horario: date.slice(11, 16) }
}

function getRoute(pathname: string): Route {
  return pathname === '/dashboard' ? '/dashboard' : '/atendimentos'
}

function formatDate(date: string) {
  return new Intl.DateTimeFormat('pt-BR').format(new Date(`${date}T12:00:00`))
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value)
}

function PlusIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
      <path d="M10 4v12M4 10h12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

function SearchIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
      <circle cx="8.8" cy="8.8" r="5.8" stroke="currentColor" strokeWidth="1.5" />
      <path d="m13.2 13.2 4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

function App() {
  const [route, setRoute] = useState<Route>(() => getRoute(window.location.pathname))
  const [atendimentos, setAtendimentos] = useState<Atendimento[]>([])
  const [modalAberto, setModalAberto] = useState(false)
  const [busca, setBusca] = useState('')
  const [erro, setErro] = useState('')
  const [form, setForm] = useState(() => ({
    cliente: '',
    telefone: '',
    filial: '',
    ...localDateTime(),
    motivo: '',
    atendente: '',
    venda: 'nao',
    valor: '',
    pedido: '',
    observacoes: '',
  }))

  useEffect(() => {
    if (window.location.pathname === '/') {
      window.history.replaceState(null, '', '/atendimentos')
    }

    function handlePopState() {
      setRoute(getRoute(window.location.pathname))
    }

    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  useEffect(() => {
    if (!modalAberto) return

    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setModalAberto(false)
    }

    window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [modalAberto])

  const hoje = localDateTime().data
  const registrosDaRota = route === '/dashboard'
    ? atendimentos
    : atendimentos.filter((atendimento) => atendimento.data === hoje)
  const filtrados = registrosDaRota.filter((atendimento) => {
    const termo = busca.trim().toLocaleLowerCase('pt-BR')
    return (
      !termo ||
      atendimento.cliente.toLocaleLowerCase('pt-BR').includes(termo) ||
      atendimento.telefone.includes(termo) ||
      atendimento.filial.includes(termo) ||
      atendimento.atendente.toLocaleLowerCase('pt-BR').includes(termo) ||
      atendimento.motivo.toLocaleLowerCase('pt-BR').includes(termo)
    )
  })

  function navegarPara(destino: Route) {
    window.history.pushState(null, '', destino)
    setRoute(destino)
    setBusca('')
  }

  function atualizarCampo(campo: keyof typeof form, valor: string) {
    setForm((atual) => ({ ...atual, [campo]: valor }))
  }

  function abrirModal() {
    setErro('')
    setForm((atual) => ({ ...atual, ...localDateTime() }))
    setModalAberto(true)
  }

  function salvarAtendimento(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const valor = form.venda === 'sim' ? Number(form.valor.replace(',', '.')) : 0

    if (form.venda === 'sim' && (!Number.isFinite(valor) || valor < 0)) {
      setErro('Informe um valor de venda válido.')
      return
    }

    setAtendimentos((anteriores) => [
      {
        id: Date.now(),
        cliente: form.cliente.trim(),
        telefone: form.telefone.trim(),
        filial: form.filial.trim(),
        data: form.data,
        horario: form.horario,
        motivo: form.motivo,
        atendente: form.atendente.trim(),
        venda: form.venda === 'sim',
        valor,
        pedido: form.pedido.trim(),
        observacoes: form.observacoes.trim(),
      },
      ...anteriores,
    ])
    setModalAberto(false)
    setForm({
      cliente: '',
      telefone: '',
      filial: '',
      ...localDateTime(),
      motivo: '',
      atendente: '',
      venda: 'nao',
      valor: '',
      pedido: '',
      observacoes: '',
    })
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a
          className="brand"
          href="/atendimentos"
          aria-label="Atende, início"
          onClick={(event) => {
            event.preventDefault()
            navegarPara('/atendimentos')
          }}
        >
          <span className="brand-mark">a</span>
          <span>atende<span className="brand-dot">.</span></span>
        </a>
        <div className="topbar-caption">PAINEL DE ATENDIMENTO</div>
        <div className="profile" aria-label="Perfil do usuário">
          <span className="profile-avatar">A</span>
          <span className="profile-name">Atendimento</span>
        </div>
      </header>

      <div className="app-body">
        <aside className="sidebar">
          <p className="sidebar-label">MENU PRINCIPAL</p>
          <nav aria-label="Navegação principal" className="sidebar-nav">
            <a
              aria-current={route === '/atendimentos' ? 'page' : undefined}
              className="nav-link"
              href="/atendimentos"
              onClick={(event) => {
                event.preventDefault()
                navegarPara('/atendimentos')
              }}
            >
              <span aria-hidden="true" className="nav-icon">
                <svg viewBox="0 0 20 20" fill="none">
                  <rect x="3" y="4.5" width="14" height="13" rx="2" stroke="currentColor" strokeWidth="1.5" />
                  <path d="M6.5 2.8v3.4M13.5 2.8v3.4M3.5 8h13M10 10.5v3l2 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </span>
              Atendimentos
            </a>
            <a
              aria-current={route === '/dashboard' ? 'page' : undefined}
              className="nav-link"
              href="/dashboard"
              onClick={(event) => {
                event.preventDefault()
                navegarPara('/dashboard')
              }}
            >
              <span aria-hidden="true" className="nav-icon">
                <svg viewBox="0 0 20 20" fill="none">
                  <rect x="3" y="3" width="5.5" height="5.5" rx="1.2" stroke="currentColor" strokeWidth="1.5" />
                  <rect x="11.5" y="3" width="5.5" height="5.5" rx="1.2" stroke="currentColor" strokeWidth="1.5" />
                  <rect x="3" y="11.5" width="5.5" height="5.5" rx="1.2" stroke="currentColor" strokeWidth="1.5" />
                  <rect x="11.5" y="11.5" width="5.5" height="5.5" rx="1.2" stroke="currentColor" strokeWidth="1.5" />
                </svg>
              </span>
              Dashboard
            </a>
          </nav>
        </aside>

        <div className="page-content">
        <section className="page-heading">
          <div>
            <p className="eyebrow">
              {route === '/dashboard' ? 'HISTÓRICO' : 'ATENDIMENTOS DO DIA'}
            </p>
            <h1>
              {route === '/dashboard' ? 'Histórico de atendimentos' : 'Atendimentos de hoje'}
            </h1>
            <p className="page-description">
              {route === '/dashboard'
                ? 'Consulte todos os atendimentos registrados.'
                : 'Acompanhe os contatos registrados hoje.'}
            </p>
          </div>
          {route === '/atendimentos' && (
            <button className="primary-button" type="button" onClick={abrirModal}>
              <PlusIcon />
              Novo atendimento
            </button>
          )}
        </section>

        <section
          className="summary-grid"
          aria-label={route === '/dashboard' ? 'Resumo do histórico' : 'Resumo de hoje'}
        >
          <article className="summary-card">
            <span className="summary-label">
              {route === '/dashboard' ? 'Atendimentos registrados' : 'Atendimentos de hoje'}
            </span>
            <strong>{registrosDaRota.length}</strong>
            <span className="summary-footnote">
              {route === '/dashboard' ? 'no histórico' : 'registrados hoje'}
            </span>
          </article>
          <article className="summary-card">
            <span className="summary-label">Vendas realizadas</span>
            <strong>{registrosDaRota.filter((item) => item.venda).length}</strong>
            <span className="summary-footnote">
              {route === '/dashboard' ? 'no histórico' : 'hoje'}
            </span>
          </article>
          <article className="summary-card summary-card-highlight">
            <span className="summary-label">Valor em vendas</span>
            <strong>
              {formatCurrency(
                registrosDaRota.reduce((total, item) => total + item.valor, 0),
              )}
            </strong>
            <span className="summary-footnote">
              {route === '/dashboard' ? 'valor total registrado' : 'valor vendido hoje'}
            </span>
          </article>
        </section>

        <section className="records-panel">
          <div className="records-heading">
            <div>
              <h2>{route === '/dashboard' ? 'Todos os atendimentos' : 'Atendimentos de hoje'}</h2>
              <p>
                {route === '/dashboard'
                  ? 'Histórico completo dos atendimentos registrados.'
                  : 'Lista dos atendimentos realizados na data de hoje.'}
              </p>
            </div>
            <label className="search-field">
              <SearchIcon />
              <input
                aria-label="Buscar atendimentos"
                placeholder="Buscar cliente ou atendente"
                value={busca}
                onChange={(event) => setBusca(event.target.value)}
              />
            </label>
          </div>

          {filtrados.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">
                {busca ? <SearchIcon /> : <PlusIcon />}
              </div>
              <h3>{busca ? 'Nenhum resultado encontrado' : 'Nenhum atendimento por aqui'}</h3>
              <p>
                {busca
                  ? 'Tente buscar por outro nome, telefone ou motivo.'
                  : route === '/dashboard'
                    ? 'Os atendimentos registrados aparecerão aqui.'
                    : 'Registre um atendimento para começar a acompanhar o dia.'}
              </p>
              {!busca && route === '/atendimentos' && (
                <button className="secondary-button" type="button" onClick={abrirModal}>
                  <PlusIcon />
                  Registrar atendimento
                </button>
              )}
            </div>
          ) : (
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Cliente</th>
                    <th>Data e hora</th>
                    <th>Motivo</th>
                    <th>Atendido por</th>
                    <th>Venda</th>
                    <th className="amount-cell">Valor</th>
                  </tr>
                </thead>
                <tbody>
                  {filtrados.map((atendimento) => (
                    <tr key={atendimento.id}>
                      <td>
                        <span className="customer-name">{atendimento.cliente}</span>
                        {atendimento.telefone && (
                          <span className="customer-phone">{atendimento.telefone}</span>
                        )}
                        {atendimento.filial && (
                          <span className="customer-phone">Filial {atendimento.filial}</span>
                        )}
                        {!atendimento.telefone && !atendimento.filial && (
                          <span className="customer-phone">—</span>
                        )}
                      </td>
                      <td>{formatDate(atendimento.data)} <span className="table-time">{atendimento.horario}</span></td>
                      <td><span className="reason-tag">{atendimento.motivo}</span></td>
                      <td>{atendimento.atendente}</td>
                      <td>
                        <span className={`sale-status ${atendimento.venda ? 'sale-status-yes' : ''}`}>
                          {atendimento.venda ? 'Realizada' : 'Não realizada'}
                        </span>
                      </td>
                      <td className="amount-cell">{atendimento.venda ? formatCurrency(atendimento.valor) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
        <footer className="page-footer">ATENDE <span>·</span> GESTÃO DE ATENDIMENTOS</footer>
        </div>
      </div>

      {modalAberto && (
        <div
          className="modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setModalAberto(false)
          }}
        >
          <section
            aria-labelledby="modal-title"
            aria-modal="true"
            className="modal-card"
            role="dialog"
          >
            <div className="modal-heading">
              <div>
                <p className="eyebrow">NOVO REGISTRO</p>
                <h2 id="modal-title">Novo atendimento</h2>
                <p>Preencha os dados do contato realizado.</p>
              </div>
              <button
                aria-label="Fechar formulário"
                className="close-button"
                onClick={() => setModalAberto(false)}
                type="button"
              >
                ×
              </button>
            </div>

            <form className="attendance-form" onSubmit={salvarAtendimento}>
              <div className="form-section-title">Dados do cliente</div>
              <div className="form-grid form-grid-three">
                <label className="form-field">
                  <span>Nome do cliente <b>*</b></span>
                  <input
                    autoFocus
                    autoComplete="name"
                    onChange={(event) => atualizarCampo('cliente', event.target.value)}
                    placeholder="Ex.: Maria Silva"
                    required
                    value={form.cliente}
                  />
                </label>
                <label className="form-field">
                  <span>Telefone / WhatsApp</span>
                  <input
                    autoComplete="tel"
                    onChange={(event) => atualizarCampo('telefone', event.target.value)}
                    placeholder="(00) 00000-0000"
                    type="tel"
                    value={form.telefone}
                  />
                </label>
                <label className="form-field">
                  <span>Número da filial</span>
                  <input
                    inputMode="numeric"
                    onChange={(event) => atualizarCampo('filial', event.target.value)}
                    placeholder="Ex.: 01"
                    value={form.filial}
                  />
                </label>
              </div>

              <div className="form-section-title">Detalhes do atendimento</div>
              <div className="form-grid form-grid-three">
                <label className="form-field">
                  <span>Data <b>*</b></span>
                  <input
                    onChange={(event) => atualizarCampo('data', event.target.value)}
                    required
                    type="date"
                    value={form.data}
                  />
                </label>
                <label className="form-field">
                  <span>Horário <b>*</b></span>
                  <input
                    onChange={(event) => atualizarCampo('horario', event.target.value)}
                    required
                    type="time"
                    value={form.horario}
                  />
                </label>
                <label className="form-field">
                  <span>Motivo do contato <b>*</b></span>
                  <select
                    onChange={(event) => atualizarCampo('motivo', event.target.value)}
                    required
                    value={form.motivo}
                  >
                    <option disabled value="">Selecione</option>
                    {motivos.map((motivo) => <option key={motivo}>{motivo}</option>)}
                  </select>
                </label>
                <label className="form-field">
                  <span>Quem atendeu <b>*</b></span>
                  <input
                    onChange={(event) => atualizarCampo('atendente', event.target.value)}
                    placeholder="Nome do atendente"
                    required
                    value={form.atendente}
                  />
                </label>
                <label className="form-field">
                  <span>Houve venda? <b>*</b></span>
                  <select
                    onChange={(event) => atualizarCampo('venda', event.target.value)}
                    value={form.venda}
                  >
                    <option value="nao">Não</option>
                    <option value="sim">Sim</option>
                  </select>
                </label>
                {form.venda === 'sim' && (
                  <label className="form-field">
                    <span>Valor da venda (R$) <b>*</b></span>
                    <input
                      inputMode="decimal"
                      min="0"
                      onChange={(event) => atualizarCampo('valor', event.target.value)}
                      placeholder="0,00"
                      required
                      type="number"
                      value={form.valor}
                      step="0.01"
                    />
                  </label>
                )}
                <label className="form-field">
                  <span>Número do pedido</span>
                  <input
                    onChange={(event) => atualizarCampo('pedido', event.target.value)}
                    placeholder="Ex.: #10245"
                    value={form.pedido}
                  />
                </label>
              </div>

              <label className="form-field">
                <span>Observações</span>
                <textarea
                  onChange={(event) => atualizarCampo('observacoes', event.target.value)}
                  placeholder="Adicione informações importantes sobre o atendimento..."
                  rows={3}
                  value={form.observacoes}
                />
              </label>

              {erro && <p className="form-error" role="alert">{erro}</p>}

              <div className="modal-actions">
                <button
                  className="secondary-button"
                  onClick={() => setModalAberto(false)}
                  type="button"
                >
                  Cancelar
                </button>
                <button className="primary-button" type="submit">
                  Salvar atendimento
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  )
}

export default App
