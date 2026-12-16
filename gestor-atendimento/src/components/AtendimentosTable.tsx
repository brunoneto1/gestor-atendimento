import { useState } from 'react'
import { formatCurrency, formatDate } from '../lib/format'
import type { Atendimento } from '../types'
import DatePicker from './DatePicker'
import { PlusIcon, SearchIcon } from './Icons'

const HISTORY_PAGE_SIZE = 25

type AtendimentosTableProps = {
  records: Atendimento[]
  period: 'today' | 'history'
  onNewAttendance?: () => void
  onEditAttendance?: (atendimento: Atendimento) => void
  onDeleteAttendance?: (atendimento: Atendimento) => void
  showSearch?: boolean
  showHistoryFilters?: boolean
  emptyMessage?: string
  onClearFilters?: () => void
}

export default function AtendimentosTable({
  records,
  period,
  onNewAttendance,
  onEditAttendance,
  onDeleteAttendance,
  showSearch = true,
  showHistoryFilters = true,
  emptyMessage,
  onClearFilters,
}: AtendimentosTableProps) {
  const [busca, setBusca] = useState('')
  const [dataInicial, setDataInicial] = useState('')
  const [dataFinal, setDataFinal] = useState('')
  const [pagina, setPagina] = useState(1)
  const history = period === 'history'
  const showActions = Boolean(onEditAttendance && onDeleteAttendance)
  const showLocalFilters = history && showHistoryFilters
  const termo = busca.trim().toLocaleLowerCase('pt-BR')
  const filtrados = records.filter((atendimento) => {
    return (
      (!showLocalFilters || !dataInicial || atendimento.data >= dataInicial) &&
      (!showLocalFilters || !dataFinal || atendimento.data <= dataFinal) &&
      (
        (!showSearch || !termo) ||
        atendimento.cliente.toLocaleLowerCase('pt-BR').includes(termo) ||
        atendimento.telefone.includes(termo) ||
        atendimento.filial.toLocaleLowerCase('pt-BR').includes(termo) ||
        atendimento.atendente.toLocaleLowerCase('pt-BR').includes(termo) ||
        atendimento.motivo.toLocaleLowerCase('pt-BR').includes(termo)
      )
    )
  })
  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / HISTORY_PAGE_SIZE))
  const paginaAtual = Math.min(pagina, totalPaginas)
  const inicioPagina = (paginaAtual - 1) * HISTORY_PAGE_SIZE
  const registrosDaPagina = history
    ? filtrados.slice(inicioPagina, inicioPagina + HISTORY_PAGE_SIZE)
    : filtrados
  const temFiltros = Boolean(
    (showSearch && termo) ||
    (showLocalFilters && (dataInicial || dataFinal)),
  )

  function limparFiltros() {
    setBusca('')
    setDataInicial('')
    setDataFinal('')
    setPagina(1)
  }

  return (
    <section className="records-panel">
      <div className="records-heading">
        <div>
          <h2>{history ? 'Todos os atendimentos' : 'Atendimentos de hoje'}</h2>
          <p>
            {history
              ? 'Histórico completo dos atendimentos registrados.'
              : 'Lista dos atendimentos realizados na data de hoje.'}
          </p>
        </div>
        {showSearch && (
          <label className="search-field">
            <SearchIcon />
            <input
              aria-label="Buscar atendimentos"
              placeholder="Buscar cliente ou atendente"
              value={busca}
              onChange={(event) => {
                setBusca(event.target.value)
                setPagina(1)
              }}
            />
          </label>
        )}
      </div>

      {showLocalFilters && (
        <div className="records-filters">
          <div className="records-date-field">
            <span>Data inicial</span>
            <DatePicker
              label="data inicial"
              max={dataFinal || undefined}
              onChange={(value) => {
                setDataInicial(value)
                setPagina(1)
              }}
              value={dataInicial}
            />
          </div>
          <div className="records-date-field">
            <span>Data final</span>
            <DatePicker
              label="data final"
              min={dataInicial || undefined}
              onChange={(value) => {
                setDataFinal(value)
                setPagina(1)
              }}
              value={dataFinal}
            />
          </div>
          {temFiltros && (
            <button className="table-action-button" onClick={limparFiltros} type="button">
              Limpar filtros
            </button>
          )}
        </div>
      )}

      {filtrados.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">
            {emptyMessage || temFiltros ? <SearchIcon /> : <PlusIcon />}
          </div>
          <h3>
            {emptyMessage ?? (temFiltros
              ? 'Nenhum resultado encontrado'
              : 'Nenhum atendimento por aqui')}
          </h3>
          <p>
            {emptyMessage || temFiltros
              ? 'Tente buscar por outro nome, telefone ou motivo.'
              : history
                ? 'Os atendimentos registrados aparecerão aqui.'
                : 'Registre um atendimento para começar a acompanhar o dia.'}
          </p>
          {(temFiltros || emptyMessage) && onClearFilters && (
            <button className="secondary-button" onClick={onClearFilters} type="button">
              Limpar filtros
            </button>
          )}
          {temFiltros && !history && !onClearFilters && (
            <button className="secondary-button" onClick={limparFiltros} type="button">
              Limpar filtros
            </button>
          )}
          {!temFiltros && !history && onNewAttendance && (
            <button className="secondary-button" type="button" onClick={onNewAttendance}>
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
                {showActions && <th className="table-actions-heading">Ações</th>}
              </tr>
            </thead>
            <tbody>
              {registrosDaPagina.map((atendimento) => (
                <tr key={atendimento.id}>
                  <td>
                    <span className="customer-name">{atendimento.cliente}</span>
                    {atendimento.telefone && (
                      <span className="customer-phone">{atendimento.telefone}</span>
                    )}
                    {atendimento.filial && (
                      <span className="customer-phone">{atendimento.filial}</span>
                    )}
                    {!atendimento.telefone && !atendimento.filial && (
                      <span className="customer-phone">—</span>
                    )}
                  </td>
                  <td>
                    {formatDate(atendimento.data)}{' '}
                    <span className="table-time">{atendimento.horario}</span>
                  </td>
                  <td><span className="reason-tag">{atendimento.motivo}</span></td>
                  <td>{atendimento.atendente}</td>
                  <td>
                    <span className={`sale-status ${atendimento.venda ? 'sale-status-yes' : ''}`}>
                      {atendimento.venda ? 'Realizada' : 'Não realizada'}
                    </span>
                  </td>
                  <td className="amount-cell">
                    {atendimento.venda ? formatCurrency(atendimento.valor) : '—'}
                  </td>
                  {showActions && (
                    <td className="table-actions">
                      <button
                        aria-label={`Editar atendimento de ${atendimento.cliente}`}
                        className="table-action-button"
                        onClick={() => onEditAttendance?.(atendimento)}
                        type="button"
                      >
                        Editar
                      </button>
                      <button
                        aria-label={`Excluir atendimento de ${atendimento.cliente}`}
                        className="table-action-button table-action-button-danger"
                        onClick={() => onDeleteAttendance?.(atendimento)}
                        type="button"
                      >
                        Excluir
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {history && (
        <div className="table-pagination">
          <span aria-live="polite">
            {filtrados.length === 0
              ? 'Exibindo 0 atendimentos'
              : `Exibindo ${inicioPagina + 1}–${Math.min(
                inicioPagina + HISTORY_PAGE_SIZE,
                filtrados.length,
              )} de ${filtrados.length} atendimentos`}
          </span>
          {totalPaginas > 1 && (
            <nav aria-label="Paginação do histórico" className="pagination-controls">
              <button
                className="pagination-button"
                disabled={paginaAtual === 1}
                onClick={() => setPagina((atual) => Math.max(1, atual - 1))}
                type="button"
              >
                Anterior
              </button>
              <span aria-current="page">Página {paginaAtual} de {totalPaginas}</span>
              <button
                className="pagination-button"
                disabled={paginaAtual === totalPaginas}
                onClick={() => setPagina((atual) => Math.min(totalPaginas, atual + 1))}
                type="button"
              >
                Próxima
              </button>
            </nav>
          )}
        </div>
      )}
    </section>
  )
}
