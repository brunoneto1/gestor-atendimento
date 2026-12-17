export type Periodo = {
  dataInicial: string
  dataFinal: string
}

function formatarDataLocal(data: Date) {
  const ano = data.getFullYear()
  const mes = String(data.getMonth() + 1).padStart(2, '0')
  const dia = String(data.getDate()).padStart(2, '0')
  return `${ano}-${mes}-${dia}`
}

export function hojeLocal(): Periodo {
  const hoje = formatarDataLocal(new Date())
  return { dataInicial: hoje, dataFinal: hoje }
}

export function periodoMesAtual(): Periodo {
  const agora = new Date()
  const ano = agora.getFullYear()
  const mes = agora.getMonth()
  return {
    dataInicial: formatarDataLocal(new Date(ano, mes, 1)),
    dataFinal: formatarDataLocal(new Date(ano, mes + 1, 0)),
  }
}

export function periodoMesAnterior(): Periodo {
  const agora = new Date()
  const ano = agora.getFullYear()
  const mes = agora.getMonth() - 1
  return {
    dataInicial: formatarDataLocal(new Date(ano, mes, 1)),
    dataFinal: formatarDataLocal(new Date(ano, mes + 1, 0)),
  }
}

export function periodoUltimosDias(n: number): Periodo {
  if (!Number.isInteger(n) || n < 1) {
    throw new RangeError('O número de dias deve ser um inteiro positivo.')
  }

  const hoje = new Date()
  const dataFinal = formatarDataLocal(hoje)
  const dataInicial = formatarDataLocal(
    new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - n + 1),
  )
  return { dataInicial, dataFinal }
}
