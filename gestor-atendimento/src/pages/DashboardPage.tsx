import AtendimentosTable from '../components/AtendimentosTable'
import SummaryCards from '../components/SummaryCards'
import { useAtendimentos } from '../context/AtendimentosContext'

export default function DashboardPage() {
  const { atendimentos } = useAtendimentos()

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
      <AtendimentosTable records={atendimentos} period="history" />
    </>
  )
}
