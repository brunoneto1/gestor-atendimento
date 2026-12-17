import { useEffect, useRef } from 'react'
import AtendimentosTable from '../components/AtendimentosTable'
import AtendimentoModal, { type AtendimentoModalRef } from '../components/AtendimentoModal'
import { PlusIcon } from '../components/Icons'
import SummaryCards from '../components/SummaryCards'
import { useAtendimentos } from '../context/AtendimentosContext'
import { localDateTime } from '../lib/format'
import { hojeLocal } from '../lib/periodos'

export default function AtendimentosPage() {
  const {
    atendimentos,
    loading,
    erro,
    carregarPeriodo,
    adicionarAtendimento,
  } = useAtendimentos()
  const modalRef = useRef<AtendimentoModalRef>(null)

  useEffect(() => {
    void carregarPeriodo(hojeLocal())
  }, [carregarPeriodo])

  if (loading) {
    return <p className="page-description" role="status">Carregando…</p>
  }

  if (erro) {
    return (
      <section className="empty-state" role="alert">
        <p>{erro}</p>
        <button
          className="secondary-button"
          onClick={() => void carregarPeriodo(hojeLocal())}
          type="button"
        >
          Tentar de novo
        </button>
      </section>
    )
  }

  const registrosDeHoje = atendimentos.filter(
    (atendimento) => atendimento.data === localDateTime().data,
  )

  return (
    <>
      <section className="page-heading">
        <div>
          <p className="eyebrow"></p>
          <h1>Atendimentos de hoje</h1>
          <p className="page-description">Acompanhe os contatos registrados hoje.</p>
        </div>
        <button className="primary-button" type="button" onClick={() => modalRef.current?.open()}>
          <PlusIcon />
          Novo atendimento
        </button>
      </section>

      <SummaryCards records={registrosDeHoje} period="today" />
      <AtendimentosTable
        records={registrosDeHoje}
        period="today"
        onNewAttendance={() => modalRef.current?.open()}
      />
      <AtendimentoModal ref={modalRef} onSave={adicionarAtendimento} />
    </>
  )
}
