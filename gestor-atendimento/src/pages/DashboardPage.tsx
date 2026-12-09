import { useRef, useState } from 'react'
import AtendimentosTable from '../components/AtendimentosTable'
import AtendimentoModal, { type AtendimentoModalRef } from '../components/AtendimentoModal'
import ConfirmDialog from '../components/ConfirmDialog'
import SummaryCards from '../components/SummaryCards'
import type { Atendimento } from '../types'
import { useAtendimentos } from '../context/AtendimentosContext'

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

      <SummaryCards records={atendimentos} period="history" />
      <AtendimentosTable
        records={atendimentos}
        period="history"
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
