import { useMemo } from 'react'
import {
  calcularIndicadores,
  porAtendente,
  porFilial,
  porHora,
  porMotivo,
  serieDiaria,
  serieSemanal,
} from '../../lib/indicadores'
import type { Atendimento } from '../../types'
import AreaChart from './AreaChart'
import BentoTile from './BentoTile'
import MeterList, { type MeterItem } from './MeterList'
import MiniBars from './MiniBars'
import Ring from './Ring'

type PainelIndicadoresProps = {
  registros: Atendimento[]
  periodo: string
  carregando: boolean
}

const moeda = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
})

const numero = new Intl.NumberFormat('pt-BR')

const percentual = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})

function plural(total: number, singular: string, pluralValue: string) {
  return total === 1 ? singular : pluralValue
}

function obterMaximo(itens: { atendimentos: number }[]) {
  return Math.max(0, ...itens.map((item) => item.atendimentos))
}

function BarChartHours({ data }: { data: ReturnType<typeof porHora> }) {
  if (data.length === 0) {
    return (
      <div
        aria-label="Horários de pico: sem dados no período."
        className="bento-chart-empty"
        role="img"
      >
        Sem dados no período
      </div>
    )
  }

  const maximo = Math.max(...data.map((item) => item.atendimentos), 1)
  const horarioPico = data.reduce((pico, item) =>
    item.atendimentos > pico.atendimentos ? item : pico,
  )

  return (
    <div
      aria-label={`Horários de pico, máximo de ${horarioPico.atendimentos} atendimentos às ${horarioPico.hora}h.`}
      className="bento-hour-bars"
      role="img"
    >
      {data.map((item) => {
        const altura = item.atendimentos === 0
          ? 2
          : Math.max(5, (item.atendimentos / maximo) * 100)
        const hora = `${item.hora}h`
        return (
          <span className="bento-hour-column" key={item.hora}>
            <span
              aria-hidden="true"
              className="bento-hour-bar"
              style={{ height: `${altura}%` }}
              title={`${hora} · ${item.atendimentos} ${plural(item.atendimentos, 'atendimento', 'atendimentos')}`}
            />
            <span aria-hidden="true" className="bento-hour-label">{item.hora}</span>
          </span>
        )
      })}
    </div>
  )
}

export default function PainelIndicadores({
  registros,
  periodo,
  carregando,
}: PainelIndicadoresProps) {
  const indicadores = useMemo(() => calcularIndicadores(registros), [registros])
  const serie = useMemo(() => serieDiaria(registros), [registros])
  const semanal = serie.length > 90
  const serieExibida = useMemo(
    () => semanal ? serieSemanal(serie) : serie,
    [semanal, serie],
  )
  const motivos = useMemo(() => porMotivo(registros).slice(0, 7), [registros])
  const atendentes = useMemo(() => porAtendente(registros), [registros])
  const todasFiliais = useMemo(
    () => porFilial(registros, Number.MAX_SAFE_INTEGER),
    [registros],
  )
  const filiais = todasFiliais.slice(0, 6)
  const horas = useMemo(() => porHora(registros), [registros])

  const maxMotivos = obterMaximo(motivos)
  const maxAtendentes = obterMaximo(atendentes)
  const maiorMotivo = motivos[0]
  const maiorAtendente = atendentes[0]
  const maiorFilial = filiais[0]
  const totalAtribuicoes = todasFiliais.reduce(
    (total, filial) => total + filial.atendimentos,
    0,
  )
  const motivosLista: MeterItem[] = motivos.map((item) => ({
    label: item.motivo,
    count: item.atendimentos,
    percent: maxMotivos === 0 ? 0 : (item.atendimentos / maxMotivos) * 100,
    detail: `${numero.format(item.atendimentos)} ${plural(item.atendimentos, 'atendimento', 'atendimentos')}`,
  }))
  const atendentesLista: MeterItem[] = atendentes.map((item) => ({
    label: item.atendente,
    count: item.atendimentos,
    percent: maxAtendentes === 0 ? 0 : (item.atendimentos / maxAtendentes) * 100,
    detail: `${numero.format(item.atendimentos)} atend. · ${numero.format(item.vendas)} vendas · ${percentual.format(item.conversao)}%`,
  }))
  const filiaisLista: MeterItem[] = filiais.map((item) => {
    const participacao = totalAtribuicoes === 0
      ? 0
      : (item.atendimentos / totalAtribuicoes) * 100
    return {
      label: item.filial,
      count: item.atendimentos,
      percent: participacao,
      detail: `${numero.format(item.atendimentos)} · ${percentual.format(participacao)}%`,
    }
  })

  return (
    <div className="bento-wrapper">
      <div
        aria-busy={carregando}
        aria-label="Painel de indicadores e gráficos"
        className={`bento-board${carregando ? ' bento-board-loading' : ''}`}
        role="region"
      >
        <BentoTile className="bento-tile-hero" order={0} title="Atendimentos">
          <strong className="bento-hero-value">{numero.format(indicadores.total)}</strong>
          <p className="bento-subtitle">{periodo}</p>
          <AreaChart data={serieExibida} semanal={semanal} />
        </BentoTile>

        <BentoTile className="bento-tile-sales" order={1} title="Valor em cancelamento">
          <strong className="bento-value bento-highlight-value">
            {moeda.format(indicadores.valorCancelamento)}
          </strong>
          <MiniBars data={serieExibida} semanal={semanal} />
        </BentoTile>

        <BentoTile className="bento-tile-value" order={2} title="Valor em vendas">
          <strong className="bento-value bento-highlight-value">
            {moeda.format(indicadores.valorVendas)}
          </strong>
          <p className="bento-subtitle">valor vendido no período</p>
        </BentoTile>

        <BentoTile className="bento-tile-conversion" order={3} title="Taxa de conversão">
          <div className="bento-ring-wrap">
            <Ring
              ariaLabel={`Taxa de conversão de ${percentual.format(indicadores.conversao)}%, com ${indicadores.vendas} vendas em ${indicadores.total} atendimentos.`}
              label={`${percentual.format(indicadores.conversao)}%`}
              value={indicadores.conversao}
            />
            <p className="bento-subtitle">
              {numero.format(indicadores.vendas)} vendas em {numero.format(indicadores.total)} atendimentos
            </p>
          </div>
        </BentoTile>

        <BentoTile className="bento-tile-ticket" order={4} title="Ticket médio">
          <strong className="bento-value">
            {indicadores.ticketMedio === null ? '—' : moeda.format(indicadores.ticketMedio)}
          </strong>
          <p className="bento-subtitle">por venda</p>
        </BentoTile>

        <BentoTile className="bento-tile-motives" order={5} title="Por motivo">
          <MeterList
            ariaLabel={maiorMotivo
              ? `Atendimentos por motivo, maior volume: ${maiorMotivo.atendimentos} atendimentos em ${maiorMotivo.motivo}.`
              : 'Atendimentos por motivo: sem dados no período.'}
            items={motivosLista}
          />
        </BentoTile>

        <BentoTile className="bento-tile-tall bento-tile-attendants" order={6} title="Por atendente">
          <MeterList
            ariaLabel={maiorAtendente
              ? `Atendimentos por atendente, maior volume: ${maiorAtendente.atendimentos} para ${maiorAtendente.atendente}.`
              : 'Atendimentos por atendente: sem dados no período.'}
            items={atendentesLista}
          />
        </BentoTile>

        <BentoTile className="bento-tile-tall bento-tile-branches" order={7} title="Top filiais">
          <MeterList
            ariaLabel={maiorFilial
              ? `Top ${filiais.length} filiais, maior volume: ${maiorFilial.atendimentos} para ${maiorFilial.filial}; percentual sobre ${totalAtribuicoes} atribuições.`
              : 'Top filiais: sem dados no período.'}
            items={filiaisLista}
          />
        </BentoTile>

        <BentoTile className="bento-tile-hours" order={8} title="Horários de pico">
          <BarChartHours data={horas} />
          <p className="bento-hour-note">Não inclui registros sem horário</p>
        </BentoTile>
      </div>
    </div>
  )
}
