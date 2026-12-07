import { useRef } from 'react'
import AtendimentosTable from '../components/AtendimentosTable'
import NovoAtendimentoModal, {
  type NovoAtendimentoModalRef,
} from '../components/NovoAtendimentoModal'
import { PlusIcon } from '../components/Icons'
import SummaryCards from '../components/SummaryCards'
import { useAtendimentos } from '../context/AtendimentosContext'
import { localDateTime } from '../lib/format'

export default function AtendimentosPage() {
  const { atendimentos, adicionarAtendimento } = useAtendimentos()
  const modalRef = useRef<NovoAtendimentoModalRef>(null)
  const registrosDeHoje = atendimentos.filter(
    (atendimento) => atendimento.data === localDateTime().data,
  )

  return (
    <>
      <section className="page-heading">
        <div>
          <p className="eyebrow">ATENDIMENTOS DO DIA</p>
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
      <NovoAtendimentoModal ref={modalRef} onAddAtendimento={adicionarAtendimento} />
    </>
  )
}
