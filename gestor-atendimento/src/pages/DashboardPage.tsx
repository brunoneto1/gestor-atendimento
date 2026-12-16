import { useMemo, useRef, useState } from 'react'
import AtendimentosTable from '../components/AtendimentosTable'
import AtendimentoModal, { type AtendimentoModalRef } from '../components/AtendimentoModal'
import Combobox from '../components/Combobox'
import ConfirmDialog from '../components/ConfirmDialog'
import DatePicker from '../components/DatePicker'
import { DownloadIcon } from '../components/Icons'
import Select from '../components/Select'
import SummaryCards from '../components/SummaryCards'
import {
  filtrarAtendimentos,
  FILTRO_SEM_FILIAL,
  listarOpcoesAtendente,
  listarOpcoesFilial,
  listarOpcoesMotivo,
  type Filtros,
} from '../lib/filtrarAtendimentos'
import { localDateTime } from '../lib/format'
import { exportarAtendimentosXlsx } from '../lib/exportarExcel'
import type { Atendimento } from '../types'
import { useAtendimentos } from '../context/AtendimentosContext'

const filtrosVazios: Filtros = {
  busca: '',
  dataInicial: '',
  dataFinal: '',
  filial: '',
  atendente: '',
  motivo: '',
}

export default function DashboardPage() {
  const {
    atendimentos,
    loading,
    erro,
    carregarAtendimentos,
    atualizarAtendimento,
    removerAtendimento,
  } = useAtendimentos()
  const modalRef = useRef<AtendimentoModalRef>(null)
  const [atendimentoParaExcluir, setAtendimentoParaExcluir] = useState<Atendimento | null>(null)
  const [filtros, setFiltros] = useState<Filtros>(filtrosVazios)
  const [exportando, setExportando] = useState(false)
  const [erroExportacao, setErroExportacao] = useState('')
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
  const filtrosAtivos = Boolean(
    filtros.busca.trim() ||
    filtros.dataInicial ||
    filtros.dataFinal ||
    filtros.filial ||
    filtros.atendente ||
    filtros.motivo,
  )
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

  if (loading) {
    return <p className="page-description" role="status">Carregando…</p>
  }

  if (erro) {
    return (
      <section className="empty-state" role="alert">
        <p>{erro}</p>
        <button
          className="secondary-button"
          onClick={() => void carregarAtendimentos()}
          type="button"
        >
          Tentar de novo
        </button>
      </section>
    )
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
        {filtrosAtivos && (
          <button
            className="secondary-button dashboard-clear-filters"
            onClick={() => setFiltros(filtrosVazios)}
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

      <SummaryCards
        filtersActive={filtrosAtivos}
        records={atendimentosFiltrados}
        period="history"
      />
      <p aria-live="polite" className="dashboard-results-count">
        Mostrando {atendimentosFiltrados.length} de {atendimentos.length} atendimentos
      </p>
      <AtendimentosTable
        emptyMessage={filtrosAtivos
          ? 'Nenhum atendimento encontrado com esses filtros'
          : undefined}
        key={JSON.stringify(filtros)}
        onClearFilters={() => setFiltros(filtrosVazios)}
        records={atendimentosFiltrados}
        period="history"
        showHistoryFilters={false}
        showSearch={false}
        onEditAttendance={(atendimento) => modalRef.current?.open(atendimento)}
        onDeleteAttendance={(atendimento) => {
          setAtendimentoParaExcluir(atendimento)
        }}
      />
      <AtendimentoModal ref={modalRef} onSave={atualizarAtendimento} />
      <ConfirmDialog
        cliente={atendimentoParaExcluir?.cliente ?? null}
        onCancel={() => setAtendimentoParaExcluir(null)}
        onConfirm={excluirAtendimento}
      />
    </>
  )
}
