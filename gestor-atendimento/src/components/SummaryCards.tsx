import { formatCurrency } from '../lib/format'
import type { Atendimento } from '../types'

type SummaryCardsProps = {
  records: Atendimento[]
  period: 'today' | 'history'
}

export default function SummaryCards({ records, period }: SummaryCardsProps) {
  const history = period === 'history'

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
          {history ? 'no histórico' : 'registrados hoje'}
        </span>
      </article>
      <article className="summary-card">
        <span className="summary-label">Vendas realizadas</span>
        <strong>{records.filter((item) => item.venda).length}</strong>
        <span className="summary-footnote">{history ? 'no histórico' : 'hoje'}</span>
      </article>
      <article className="summary-card summary-card-highlight">
        <span className="summary-label">Valor em vendas</span>
        <strong>
          {formatCurrency(records.reduce((total, item) => total + item.valor, 0))}
        </strong>
        <span className="summary-footnote">
          {history ? 'valor total registrado' : 'valor vendido hoje'}
        </span>
      </article>
    </section>
  )
}
