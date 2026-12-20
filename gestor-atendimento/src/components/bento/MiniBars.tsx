import type { ItemSerie } from '../../lib/indicadores'

type MiniBarsProps = {
  data: ItemSerie[]
  semanal: boolean
}

function formatarData(data: string) {
  const [, mes, dia] = data.split('-')
  return `${dia}/${mes}`
}

export default function MiniBars({ data, semanal }: MiniBarsProps) {
  if (data.length === 0) {
    return (
      <div
        aria-label="Vendas por dia: sem dados no período."
        className="bento-chart-empty"
        role="img"
      >
        Sem dados no período
      </div>
    )
  }

  const maior = Math.max(...data.map((item) => item.vendas), 1)
  const totalVendas = data.reduce((total, item) => total + item.vendas, 0)

  return (
    <div
      aria-label={`Vendas por ${semanal ? 'semana' : 'dia'}: ${totalVendas} vendas no período.`}
      className="bento-mini-bars"
      role="img"
    >
      {data.map((item, index) => {
        const height = item.vendas === 0 ? 2 : Math.max(8, (item.vendas / maior) * 100)
        const label = `${formatarData(item.data)} · ${item.vendas} ${item.vendas === 1 ? 'venda' : 'vendas'}`
        return (
          <span
            aria-hidden="true"
            className={`bento-mini-bar${index === data.length - 1 ? ' bento-mini-bar-last' : ''}`}
            key={item.data}
            style={{ height: `${height}%` }}
            title={label}
          />
        )
      })}
    </div>
  )
}
