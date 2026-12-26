import type { Column } from 'write-excel-file/browser'
import type { Atendimento } from '../types'

const cabecalho = (value: string) => ({
  value,
  fontWeight: 'bold' as const,
  backgroundColor: '#8b1835',
  textColor: '#FFFFFF',
  alignVertical: 'center' as const,
})

function dataExcel(data: string) {
  const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(data)
  if (!partes) throw new Error(`Data inválida para exportação: ${data}`)

  const ano = Number(partes[1])
  const mes = Number(partes[2])
  const dia = Number(partes[3])
  const valor = new Date(ano, mes - 1, dia)

  if (
    valor.getFullYear() !== ano ||
    valor.getMonth() !== mes - 1 ||
    valor.getDate() !== dia
  ) {
    throw new Error(`Data inválida para exportação: ${data}`)
  }

  return valor
}

const colunas: Column<Atendimento>[] = [
  {
    header: cabecalho('Data'),
    width: 14,
    cell: (atendimento) => ({
      value: dataExcel(atendimento.data),
      type: Date,
      format: 'dd/mm/yyyy',
    }),
  },
  {
    header: cabecalho('Horário'),
    width: 12,
    cell: (atendimento) => ({ value: atendimento.horario, type: String }),
  },
  {
    header: cabecalho('Cliente'),
    width: 28,
    cell: (atendimento) => ({ value: atendimento.cliente, type: String }),
  },
  {
    header: cabecalho('Telefone'),
    width: 20,
    cell: (atendimento) => ({ value: atendimento.telefone, type: String }),
  },
  {
    header: cabecalho('Filial'),
    width: 20,
    cell: (atendimento) => ({ value: atendimento.filial, type: String }),
  },
  {
    header: cabecalho('Motivo'),
    width: 22,
    cell: (atendimento) => ({ value: atendimento.motivo, type: String }),
  },
  {
    header: cabecalho('Atendente'),
    width: 22,
    cell: (atendimento) => ({ value: atendimento.atendente, type: String }),
  },
  {
    header: cabecalho('Houve venda'),
    width: 16,
    cell: (atendimento) => ({
      value: atendimento.venda ? 'Sim' : 'Não',
      type: String,
    }),
  },
  {
    header: cabecalho('Valor'),
    width: 18,
    cell: (atendimento) => ({
      value: atendimento.valor,
      type: Number,
      format: '[$R$-416] #,##0.00',
    }),
  },
  {
    header: cabecalho('Valor em cancelamento'),
    width: 22,
    cell: (atendimento) => ({
      value: atendimento.valorCancelamento ?? 0,
      type: Number,
      format: '[$R$-416] #,##0.00',
    }),
  },
  {
    header: cabecalho('Nº do pedido'),
    width: 22,
    cell: (atendimento) => ({ value: atendimento.pedido, type: String }),
  },
  {
    header: cabecalho('Observações'),
    width: 40,
    cell: (atendimento) => ({
      value: atendimento.observacoes,
      type: String,
      wrap: true,
    }),
  },
]

export async function exportarAtendimentosXlsx(
  atendimentos: Atendimento[],
  nomeArquivo: string,
) {
  const { default: writeXlsxFile } = await import('write-excel-file/browser')
  await writeXlsxFile(atendimentos, {
    sheet: 'Atendimentos',
    columns: colunas,
    stickyRowsCount: 1,
    dateFormat: 'dd/mm/yyyy',
  }).toFile(nomeArquivo)
}
