import type { ItemSerie } from '../../lib/indicadores'

type MiniBarsProps = {
  data: ItemSerie[]
  semanal: boolean
}

const moeda = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
})

function formatarData(data: string) {
  const [, mes, dia] = data.split('-')
  return `${dia}/${mes}`
}

export default function MiniBars({ data, semanal }: MiniBarsProps) {
  if (data.length === 0) {
    return (
      <div
        aria-label="Valor em cancelamento por dia: sem dados no período."
        className="bento-chart-empty"
        role="img"
      >
        Sem dados no período
      </div>
    )
  }

  const maior = Math.max(...data.map((item) => item.valorCancelamento)) || 1
  const totalCanceladoEmCentavos = data.reduce(
    (total, item) => total + Math.round(item.valorCancelamento * 100),
    0,
  )
  const totalCancelado = moeda.format(totalCanceladoEmCentavos / 100)

  return (
    <div
      aria-label={`Valor em cancelamento por ${semanal ? 'semana' : 'dia'}: ${totalCancelado} no período.`}
      className="bento-mini-bars"
      role="img"
    >
      {data.map((item, index) => {
        const height = item.valorCancelamento === 0
          ? 2
          : Math.max(8, (item.valorCancelamento / maior) * 100)
        const valor = moeda.format(item.valorCancelamento)
        const label = `${formatarData(item.data)} · ${valor} em cancelamentos`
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
