import { useState } from 'react'
import { formatCurrency, formatDate } from '../lib/format'
import type { Atendimento } from '../types'
import { PlusIcon, SearchIcon } from './Icons'

type AtendimentosTableProps = {
  records: Atendimento[]
  period: 'today' | 'history'
  onNewAttendance?: () => void
  onEditAttendance?: (atendimento: Atendimento) => void
  onDeleteAttendance?: (atendimento: Atendimento) => void
}

export default function AtendimentosTable({
  records,
  period,
  onNewAttendance,
  onEditAttendance,
  onDeleteAttendance,
}: AtendimentosTableProps) {
  const [busca, setBusca] = useState('')
  const history = period === 'history'
  const showActions = Boolean(onEditAttendance && onDeleteAttendance)
  const filtrados = records.filter((atendimento) => {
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
          <div className="empty-icon">{busca ? <SearchIcon /> : <PlusIcon />}</div>
          <h3>{busca ? 'Nenhum resultado encontrado' : 'Nenhum atendimento por aqui'}</h3>
          <p>
            {busca
              ? 'Tente buscar por outro nome, telefone ou motivo.'
              : history
                ? 'Os atendimentos registrados aparecerão aqui.'
                : 'Registre um atendimento para começar a acompanhar o dia.'}
          </p>
          {!busca && !history && onNewAttendance && (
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
    </section>
  )
}
