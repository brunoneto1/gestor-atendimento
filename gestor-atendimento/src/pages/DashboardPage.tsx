import { useRef, useState } from 'react'
import AtendimentosTable from '../components/AtendimentosTable'
import AtendimentoModal, { type AtendimentoModalRef } from '../components/AtendimentoModal'
import SummaryCards from '../components/SummaryCards'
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
  const [erroExclusao, setErroExclusao] = useState<string | null>(null)

  async function excluirAtendimento(atendimentoId: number, cliente: string) {
    if (!window.confirm(`Deseja excluir o atendimento de ${cliente}?`)) return

    setErroExclusao(null)
    const mensagem = await removerAtendimento(atendimentoId)
    if (mensagem) {
      setErroExclusao(mensagem)
    }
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
      {erroExclusao && <p className="form-error" role="alert">{erroExclusao}</p>}
      <AtendimentosTable
        records={atendimentos}
        period="history"
        onEditAttendance={(atendimento) => modalRef.current?.open(atendimento)}
        onDeleteAttendance={(atendimento) => {
          void excluirAtendimento(atendimento.id, atendimento.cliente)
        }}
      />
      <AtendimentoModal ref={modalRef} onSave={atualizarAtendimento} />
    </>
  )
}
