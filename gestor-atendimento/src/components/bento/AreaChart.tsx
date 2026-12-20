import type { ItemSerie } from '../../lib/indicadores'

type AreaChartProps = {
  data: ItemSerie[]
  semanal: boolean
}

const largura = 640
const altura = 132
const margemX = 12
const margemY = 12

function formatarData(data: string) {
  const [, mes, dia] = data.split('-')
  return `${dia}/${mes}`
}

function rotuloPonto(data: string, semanal: boolean) {
  return semanal ? `Semana de ${formatarData(data)}` : formatarData(data)
}

export default function AreaChart({ data, semanal }: AreaChartProps) {
  if (data.length === 0) {
    return (
      <div
        aria-label="Atendimentos por dia: sem dados no período."
        className="bento-chart-empty"
        role="img"
      >
        Sem dados no período
      </div>
    )
  }

  const maximo = Math.max(...data.map((item) => item.atendimentos), 1)
  const maiorItem = data.reduce((maior, item) =>
    item.atendimentos > maior.atendimentos ? item : maior,
  )
  const baseY = altura - margemY
  const pontos = data.map((item, index) => {
    const x = data.length === 1
      ? largura / 2
      : margemX + (index / (data.length - 1)) * (largura - margemX * 2)
    const y = baseY - (item.atendimentos / maximo) * (altura - margemY * 2)
    return { ...item, x, y }
  })
  const caminhoLinha = pontos
    .map(({ x, y }, index) => `${index === 0 ? 'M' : 'L'} ${x} ${y}`)
    .join(' ')
  const caminhoArea = `${caminhoLinha} L ${pontos[pontos.length - 1].x} ${baseY} L ${pontos[0].x} ${baseY} Z`
  const descricao = `${semanal ? 'Atendimentos por semana' : 'Atendimentos por dia'}, máximo de ${maiorItem.atendimentos} em ${rotuloPonto(maiorItem.data, semanal)}.`

  return (
    <svg
      aria-label={descricao}
      className="bento-area-chart"
      preserveAspectRatio="none"
      role="img"
      viewBox={`0 0 ${largura} ${altura}`}
    >
      <defs>
        <linearGradient id="bento-area-gradient" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="var(--bento-accent)" stopOpacity="0.42" />
          <stop offset="100%" stopColor="var(--bento-accent)" stopOpacity="0.02" />
        </linearGradient>
      </defs>
      <line
        className="bento-area-gridline"
        x1={margemX}
        x2={largura - margemX}
        y1={baseY}
        y2={baseY}
      />
      <path d={caminhoArea} fill="url(#bento-area-gradient)" />
      <path className="bento-area-line" d={caminhoLinha} />
      {pontos.map((ponto) => (
        <circle
          className="bento-area-point"
          cx={ponto.x}
          cy={ponto.y}
          key={ponto.data}
          r="3.5"
        >
          <title>
            {`${rotuloPonto(ponto.data, semanal)} · ${ponto.atendimentos} atendimentos · ${ponto.vendas} ${ponto.vendas === 1 ? 'venda' : 'vendas'}`}
          </title>
        </circle>
      ))}
    </svg>
  )
}
