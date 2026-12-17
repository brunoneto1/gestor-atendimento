import { formatCurrency } from '../lib/format'
import type { Atendimento } from '../types'

type SummaryCardsProps = {
  records: Atendimento[]
  period: 'today' | 'history'
  filtersActive?: boolean
  periodDescription?: string
}

export default function SummaryCards({
  records,
  period,
  filtersActive = false,
  periodDescription,
}: SummaryCardsProps) {
  const history = period === 'history'
  const footnote = history
    ? periodDescription ?? (filtersActive ? 'no filtro aplicado' : 'no histórico')
    : null
  const totalCentavos = records.reduce(
    (total, item) => total + Math.round(item.valor * 100),
    0,
  )

  return (
    <section
      className="summary-grid"
      aria-label={history ? 'Resumo do histórico' : 'Resumo de hoje'}
    >
      <article className="summary-card">
        <span className="summary-label">
          {history ? 'Atendimentos registrados' : 'Atendimentos de hoje'}
        </span>
        <strong>{records.length}</strong>
        <span className="summary-footnote">
          {history ? footnote : 'registrados hoje'}
        </span>
      </article>
      <article className="summary-card">
        <span className="summary-label">Vendas realizadas</span>
        <strong>{records.filter((item) => item.venda).length}</strong>
        <span className="summary-footnote">{history ? footnote : 'hoje'}</span>
      </article>
      <article className="summary-card summary-card-highlight">
        <span className="summary-label">Valor em vendas</span>
        <strong>
          {formatCurrency(totalCentavos / 100)}
        </strong>
        <span className="summary-footnote">
          {history ? footnote : 'valor vendido hoje'}
        </span>
      </article>
    </section>
  )
}
