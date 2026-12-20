import { useEffect, useMemo, useRef, useState } from 'react'
import AtendimentosTable from '../components/AtendimentosTable'
import AtendimentoModal, { type AtendimentoModalRef } from '../components/AtendimentoModal'
import Combobox from '../components/Combobox'
import ConfirmDialog from '../components/ConfirmDialog'
import DatePicker from '../components/DatePicker'
import { DownloadIcon } from '../components/Icons'
import Select from '../components/Select'
import PainelIndicadores from '../components/bento/PainelIndicadores'
import {
  filtrarAtendimentos,
  FILTRO_SEM_FILIAL,
  listarOpcoesAtendente,
  listarOpcoesFilial,
  listarOpcoesMotivo,
  type Filtros,
} from '../lib/filtrarAtendimentos'
import { localDateTime } from '../lib/format'
import {
  periodoMesAtual,
  periodoMesAnterior,
  periodoUltimosDias,
  type Periodo,
} from '../lib/periodos'
import { exportarAtendimentosXlsx } from '../lib/exportarExcel'
import type { Atendimento } from '../types'
import { useAtendimentos } from '../context/AtendimentosContext'
import { useAuth } from '../context/AuthContext'

function criarFiltrosPadrao(): Filtros {
  return {
    busca: '',
    ...periodoMesAtual(),
    filial: '',
    atendente: '',
    motivo: '',
  }
}

function formatarData(data: string) {
  const [ano, mes, dia] = data.split('-')
  return `${dia}/${mes}/${ano}`
}

function descreverPeriodo(filtros: Filtros, filtrosExtrasAtivos: boolean) {
  let descricao = 'no histórico'

  if (filtros.dataInicial && filtros.dataFinal) {
    const inicio = /^(\d{4})-(\d{2})-(\d{2})$/.exec(filtros.dataInicial)
    const fim = /^(\d{4})-(\d{2})-(\d{2})$/.exec(filtros.dataFinal)
    const mesCompleto = inicio &&
      fim &&
      inicio[1] === fim[1] &&
      inicio[2] === fim[2] &&
      inicio[3] === '01' &&
      Number(fim[3]) === new Date(Number(fim[1]), Number(fim[2]), 0).getDate()

    if (mesCompleto && inicio && fim) {
      const nomeMes = new Intl.DateTimeFormat('pt-BR', { month: 'long' }).format(
        new Date(Number(inicio[1]), Number(inicio[2]) - 1, 1),
      )
      descricao = `em ${nomeMes} de ${inicio[1]}`
    } else {
      descricao = `de ${formatarData(filtros.dataInicial)} a ${formatarData(filtros.dataFinal)}`
    }
  } else if (filtros.dataInicial) {
    descricao = `a partir de ${formatarData(filtros.dataInicial)}`
  } else if (filtros.dataFinal) {
    descricao = `até ${formatarData(filtros.dataFinal)}`
  }

  return filtrosExtrasAtivos ? `${descricao} · com filtros` : descricao
}

function coincidePeriodo(filtros: Filtros, periodo: Periodo | null) {
  return periodo
    ? filtros.dataInicial === periodo.dataInicial && filtros.dataFinal === periodo.dataFinal
    : !filtros.dataInicial && !filtros.dataFinal
}

export default function DashboardPage() {
  const { ehAdmin, perfil } = useAuth()
  const {
    atendimentos,
    loading,
    erro,
    carregarPeriodo,
    atualizarAtendimento,
    removerAtendimento,
  } = useAtendimentos()
  const modalRef = useRef<AtendimentoModalRef>(null)
  const [atendimentoParaExcluir, setAtendimentoParaExcluir] = useState<Atendimento | null>(null)
  const [filtros, setFiltros] = useState<Filtros>(criarFiltrosPadrao)
  const [exportando, setExportando] = useState(false)
  const [erroExportacao, setErroExportacao] = useState('')
  const atalhosPeriodo: { label: string; periodo: Periodo | null }[] = [
    { label: 'Este mês', periodo: periodoMesAtual() },
    { label: 'Mês anterior', periodo: periodoMesAnterior() },
    { label: 'Últimos 30 dias', periodo: periodoUltimosDias(30) },
    { label: 'Todo o período', periodo: null },
  ]
  const atendimentosFiltrados = useMemo(
    () => filtrarAtendimentos(atendimentos, filtros),
    [atendimentos, filtros],
  )
  const opcoesFilial = useMemo(() => listarOpcoesFilial(atendimentos), [atendimentos])
  const opcoesAtendente = useMemo(() => listarOpcoesAtendente(atendimentos), [atendimentos])
  const opcoesMotivo = useMemo(() => listarOpcoesMotivo(atendimentos), [atendimentos])
  const intervaloInvertido = Boolean(
    filtros.dataInicial &&
    filtros.dataFinal &&
    filtros.dataInicial > filtros.dataFinal,
  )
  const filtrosExtrasAtivos = Boolean(
    filtros.busca.trim() || filtros.filial || filtros.atendente || filtros.motivo,
  )
  const filtrosDiferemDoPadrao = (() => {
    const padrao = criarFiltrosPadrao()
    return filtros.busca !== padrao.busca ||
      filtros.dataInicial !== padrao.dataInicial ||
      filtros.dataFinal !== padrao.dataFinal ||
      filtros.filial !== padrao.filial ||
      filtros.atendente !== padrao.atendente ||
      filtros.motivo !== padrao.motivo
  })()
  const filtrosAtivos = filtrosDiferemDoPadrao
  const descricaoPeriodo = descreverPeriodo(filtros, filtrosExtrasAtivos)
  const filiaisRestritas = perfil?.filiais ?? []
  const avisoAcessoRestrito = filiaisRestritas.length > 0
    ? `Visualização restrita: atendimentos sem filial e das filiais ${filiaisRestritas.join(', ')}.`
    : 'Visualização restrita: apenas atendimentos sem filial.'

  useEffect(() => {
    void carregarPeriodo({
      dataInicial: filtros.dataInicial || undefined,
      dataFinal: filtros.dataFinal || undefined,
    }, 300)
  }, [carregarPeriodo, filtros.dataInicial, filtros.dataFinal])
  const optionsTodos = (opcoes: string[]) => [
    { value: '', label: 'Todos' },
    ...opcoes.map((opcao) => ({
      value: opcao,
      label: opcao === FILTRO_SEM_FILIAL ? '(sem filial)' : opcao,
    })),
  ]

  function atualizarFiltro(campo: keyof Filtros, valor: string) {
    setFiltros((atuais) => ({ ...atuais, [campo]: valor }))
  }

  async function exportarListaFiltrada() {
    setErroExportacao('')
    setExportando(true)

    try {
      await exportarAtendimentosXlsx(
        atendimentosFiltrados,
        `atendimentos_${localDateTime().data}.xlsx`,
      )
    } catch (error) {
      setErroExportacao(
        error instanceof Error ? error.message : 'Não foi possível gerar o arquivo Excel.',
      )
    } finally {
      setExportando(false)
    }
  }

  async function excluirAtendimento() {
    if (!atendimentoParaExcluir) return null
    const mensagem = await removerAtendimento(atendimentoParaExcluir.id)
    if (!mensagem) setAtendimentoParaExcluir(null)
    return mensagem
  }

  return (
    <>
      <section className="page-heading">
        <div>
          <p className="eyebrow">HISTÓRICO</p>
          <h1>Histórico de atendimentos</h1>
          <p className="page-description">Consulte todos os atendimentos registrados.</p>
        </div>
      </section>

      <section aria-label="Filtros do histórico" className="dashboard-filters">
        <label className="dashboard-filter-field dashboard-filter-search">
          <span>Busca</span>
          <span className="search-field">
            <input
              aria-label="Buscar em clientes, atendentes, pedidos, observações e telefones"
              onChange={(event) => atualizarFiltro('busca', event.target.value)}
              placeholder="Cliente, atendente, pedido..."
              value={filtros.busca}
            />
          </span>
        </label>
        <div className="dashboard-period-fields">
          <div className="dashboard-filter-field">
            <span id="filtro-data-inicial-label">Data inicial</span>
            <DatePicker
              aria-labelledby="filtro-data-inicial-label"
              label="data inicial"
              onChange={(valor) => atualizarFiltro('dataInicial', valor)}
              value={filtros.dataInicial}
            />
          </div>
          <div className="dashboard-filter-field">
            <span id="filtro-data-final-label">Data final</span>
            <DatePicker
              aria-labelledby="filtro-data-final-label"
              label="data final"
              onChange={(valor) => atualizarFiltro('dataFinal', valor)}
              value={filtros.dataFinal}
            />
          </div>
        </div>
        <div aria-label="Atalhos de período" className="dashboard-period-chips">
          {atalhosPeriodo.map(({ label, periodo }) => {
            const selecionado = coincidePeriodo(filtros, periodo)
            return (
              <button
                aria-pressed={selecionado}
                className={`dashboard-period-chip${selecionado ? ' dashboard-period-chip-active' : ''}`}
                key={label}
                onClick={() => setFiltros((atuais) => ({
                  ...atuais,
                  dataInicial: periodo?.dataInicial ?? '',
                  dataFinal: periodo?.dataFinal ?? '',
                }))}
                type="button"
              >
                {label}
              </button>
            )
          })}
        </div>
        <div className="dashboard-filter-field">
          <span id="filtro-filial-label">Filial</span>
          <Combobox
            aria-labelledby="filtro-filial-label"
            onChange={(valor) => atualizarFiltro('filial', valor)}
            options={optionsTodos(opcoesFilial)}
            value={filtros.filial}
          />
        </div>
        <div className="dashboard-filter-field">
          <span id="filtro-atendente-label">Atendente</span>
          <Select
            aria-labelledby="filtro-atendente-label"
            onChange={(valor) => atualizarFiltro('atendente', valor)}
            options={optionsTodos(opcoesAtendente)}
            value={filtros.atendente}
          />
        </div>
        <div className="dashboard-filter-field">
          <span id="filtro-motivo-label">Motivo</span>
          <Select
            aria-labelledby="filtro-motivo-label"
            onChange={(valor) => atualizarFiltro('motivo', valor)}
            options={optionsTodos(opcoesMotivo)}
            value={filtros.motivo}
          />
        </div>
        {filtrosDiferemDoPadrao && (
          <button
            className="secondary-button dashboard-clear-filters"
            onClick={() => setFiltros(criarFiltrosPadrao())}
            type="button"
          >
            Limpar filtros
          </button>
        )}
        <button
          aria-busy={exportando}
          className="secondary-button dashboard-export-button"
          disabled={atendimentosFiltrados.length === 0 || exportando}
          onClick={() => void exportarListaFiltrada()}
          type="button"
        >
          {exportando ? null : <DownloadIcon />}
          {exportando ? 'Gerando…' : 'Exportar Excel'}
        </button>
        {erroExportacao && (
          <p className="dashboard-export-error" role="alert">{erroExportacao}</p>
        )}
      </section>
      {intervaloInvertido && (
        <p className="filter-warning" role="status">
          A data inicial é posterior à data final. O filtro de período será ignorado até corrigir.
        </p>
      )}
      {loading && (
        <p className="dashboard-loading-indicator" role="status">Carregando…</p>
      )}
      {erro && (
        <section className="empty-state" role="alert">
          <p>{erro}</p>
          <button
            className="secondary-button"
            onClick={() => void carregarPeriodo({
              dataInicial: filtros.dataInicial || undefined,
              dataFinal: filtros.dataFinal || undefined,
            })}
            type="button"
          >
            Tentar de novo
          </button>
        </section>
      )}

      {!ehAdmin && (
        <p className="dashboard-restricted-notice" role="note">
          {avisoAcessoRestrito}
        </p>
      )}
      <PainelIndicadores
        carregando={loading}
        periodo={descricaoPeriodo}
        registros={atendimentosFiltrados}
      />
      <p aria-live="polite" className="dashboard-results-count">
        Mostrando {atendimentosFiltrados.length} de {atendimentos.length} atendimentos
      </p>
      <AtendimentosTable
        emptyMessage={filtrosAtivos
          ? 'Nenhum atendimento encontrado com esses filtros'
          : undefined}
        key={JSON.stringify(filtros)}
        onClearFilters={() => setFiltros(criarFiltrosPadrao())}
        records={atendimentosFiltrados}
        period="history"
        showHistoryFilters={false}
        showSearch={false}
        {...(ehAdmin
          ? {
            onEditAttendance: (atendimento: Atendimento) => modalRef.current?.open(atendimento),
            onDeleteAttendance: (atendimento: Atendimento) => {
              setAtendimentoParaExcluir(atendimento)
            },
          }
          : {})}
      />
      {ehAdmin && (
        <>
          <AtendimentoModal ref={modalRef} onSave={atualizarAtendimento} />
          <ConfirmDialog
            cliente={atendimentoParaExcluir?.cliente ?? null}
            onCancel={() => setAtendimentoParaExcluir(null)}
            onConfirm={excluirAtendimento}
          />
        </>
      )}
    </>
  )
}
