import { FILIAIS } from './filiais'
import type { Atendimento } from '../types'

export type Indicadores = {
  total: number
  vendas: number
  valorVendas: number
  valorCancelamento: number
  conversao: number
  ticketMedio: number | null
}

export type ItemSerie = {
  data: string
  atendimentos: number
  vendas: number
  valor: number
  valorCancelamento: number
}

export type IndicadorMotivo = {
  motivo: string
  atendimentos: number
}

export type IndicadorAtendente = {
  atendente: string
  atendimentos: number
  vendas: number
  valor: number
  conversao: number
}

export type IndicadorFilial = {
  filial: string
  atendimentos: number
}

export type IndicadorHora = {
  hora: string
  atendimentos: number
}

type ComponentesData = {
  ano: number
  mes: number
  dia: number
}

function emCentavos(valor: number) {
  return Math.round(valor * 100)
}

function conversao(vendas: number, total: number) {
  return total === 0 ? 0 : Math.round((vendas / total) * 1000) / 10
}

function componentesData(data: string): ComponentesData | null {
  const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(data)
  if (!partes) return null

  const [ano, mes, dia] = partes.slice(1).map(Number)
  const local = new Date(ano, mes - 1, dia, 12)
  if (
    local.getFullYear() !== ano ||
    local.getMonth() !== mes - 1 ||
    local.getDate() !== dia
  ) {
    return null
  }

  return { ano, mes, dia }
}

function dataLocal(data: Date) {
  return [
    String(data.getFullYear()).padStart(4, '0'),
    String(data.getMonth() + 1).padStart(2, '0'),
    String(data.getDate()).padStart(2, '0'),
  ].join('-')
}

export function calcularIndicadores(lista: Atendimento[]): Indicadores {
  let vendas = 0
  let valorEmCentavos = 0
  let valorCancelamentoEmCentavos = 0

  for (const atendimento of lista) {
    if (atendimento.venda) {
      vendas++
      valorEmCentavos += emCentavos(atendimento.valor)
    }
    if (atendimento.motivo.trim().toLocaleLowerCase('pt-BR') === 'cancelamento') {
      valorCancelamentoEmCentavos += emCentavos(atendimento.valorCancelamento ?? 0)
    }
  }

  return {
    total: lista.length,
    vendas,
    valorVendas: valorEmCentavos / 100,
    valorCancelamento: valorCancelamentoEmCentavos / 100,
    conversao: conversao(vendas, lista.length),
    ticketMedio: vendas === 0
      ? null
      : Math.round(valorEmCentavos / vendas) / 100,
  }
}

export function serieDiaria(lista: Atendimento[]): ItemSerie[] {
  const porData = new Map<string, {
    atendimentos: number
    vendas: number
    valor: number
    valorCancelamento: number
  }>()

  for (const atendimento of lista) {
    if (!componentesData(atendimento.data)) continue
    const indicador = porData.get(atendimento.data) ?? {
      atendimentos: 0,
      vendas: 0,
      valor: 0,
      valorCancelamento: 0,
    }

    indicador.atendimentos++
    if (atendimento.venda) {
      indicador.vendas++
      indicador.valor += emCentavos(atendimento.valor)
    }
    if (atendimento.motivo.trim().toLocaleLowerCase('pt-BR') === 'cancelamento') {
      indicador.valorCancelamento += emCentavos(atendimento.valorCancelamento ?? 0)
    }
    porData.set(atendimento.data, indicador)
  }

  if (porData.size === 0) return []

  const datas = [...porData.keys()].sort()
  const inicio = componentesData(datas[0])
  const fim = componentesData(datas[datas.length - 1])
  if (!inicio || !fim) return []

  const cursor = new Date(inicio.ano, inicio.mes - 1, inicio.dia, 12)
  const ultimoDia = new Date(fim.ano, fim.mes - 1, fim.dia, 12)
  const serie: ItemSerie[] = []

  while (cursor <= ultimoDia) {
    const data = dataLocal(cursor)
    const indicador = porData.get(data)
    serie.push({
      data,
      atendimentos: indicador?.atendimentos ?? 0,
      vendas: indicador?.vendas ?? 0,
      valor: (indicador?.valor ?? 0) / 100,
      valorCancelamento: (indicador?.valorCancelamento ?? 0) / 100,
    })
    cursor.setDate(cursor.getDate() + 1)
  }

  return serie
}

export function serieSemanal(serie: ItemSerie[]): ItemSerie[] {
  const porSemana = new Map<string, {
    atendimentos: number
    vendas: number
    valor: number
    valorCancelamento: number
  }>()

  for (const item of serie) {
    const partes = componentesData(item.data)
    if (!partes) continue

    const segunda = new Date(partes.ano, partes.mes - 1, partes.dia, 12)
    segunda.setDate(segunda.getDate() - ((segunda.getDay() + 6) % 7))
    const dataSemana = dataLocal(segunda)
    const indicador = porSemana.get(dataSemana) ?? {
      atendimentos: 0,
      vendas: 0,
      valor: 0,
      valorCancelamento: 0,
    }
    indicador.atendimentos += item.atendimentos
    indicador.vendas += item.vendas
    indicador.valor += emCentavos(item.valor)
    indicador.valorCancelamento += emCentavos(item.valorCancelamento)
    porSemana.set(dataSemana, indicador)
  }

  return [...porSemana.entries()]
    .sort(([dataA], [dataB]) => dataA.localeCompare(dataB))
    .map(([data, indicador]) => ({
      data,
      atendimentos: indicador.atendimentos,
      vendas: indicador.vendas,
      valor: indicador.valor / 100,
      valorCancelamento: indicador.valorCancelamento / 100,
    }))
}

export function porMotivo(lista: Atendimento[]): IndicadorMotivo[] {
  const totais = new Map<string, number>()

  for (const atendimento of lista) {
    const motivo = atendimento.motivo.trim() || '(sem motivo)'
    totais.set(motivo, (totais.get(motivo) ?? 0) + 1)
  }

  return [...totais.entries()]
    .map(([motivo, atendimentos]) => ({ motivo, atendimentos }))
    .sort((a, b) => b.atendimentos - a.atendimentos ||
      a.motivo.localeCompare(b.motivo, 'pt-BR'))
}

export function porAtendente(lista: Atendimento[]): IndicadorAtendente[] {
  const totais = new Map<string, { atendimentos: number; vendas: number; valor: number }>()

  for (const atendimento of lista) {
    const atendente = atendimento.atendente.trim().toLocaleUpperCase('pt-BR') || '(SEM ATENDENTE)'
    const indicador = totais.get(atendente) ?? { atendimentos: 0, vendas: 0, valor: 0 }

    indicador.atendimentos++
    if (atendimento.venda) {
      indicador.vendas++
      indicador.valor += emCentavos(atendimento.valor)
    }
    totais.set(atendente, indicador)
  }

  return [...totais.entries()]
    .map(([atendente, indicador]) => ({
      atendente,
      atendimentos: indicador.atendimentos,
      vendas: indicador.vendas,
      valor: indicador.valor / 100,
      conversao: conversao(indicador.vendas, indicador.atendimentos),
    }))
    .sort((a, b) => b.atendimentos - a.atendimentos ||
      a.atendente.localeCompare(b.atendente, 'pt-BR'))
}

const filialPorNumero = new Map<number, string>()
const filialPorNome = new Map<string, string>()

for (const filial of FILIAIS) {
  const numero = /\d+/.exec(filial)?.[0]
  if (numero) filialPorNumero.set(Number(numero), filial)
  filialPorNome.set(filial.toLocaleLowerCase('pt-BR'), filial)
}

function normalizarFilial(valor: string) {
  const filial = valor.trim()
  if (!filial || filial === '-') return 'Sem filial'

  const numero = /\d+/.exec(filial)?.[0]
  if (numero) {
    const chave = Number(numero)
    return filialPorNumero.get(chave) ?? String(chave)
  }

  return filialPorNome.get(filial.toLocaleLowerCase('pt-BR')) ?? filial
}

export function porFilial(lista: Atendimento[], limite: number): IndicadorFilial[] {
  const totais = new Map<string, number>()

  for (const atendimento of lista) {
    const filiais = new Set(
      atendimento.filial.split('/').map(normalizarFilial),
    )
    for (const filial of filiais) {
      totais.set(filial, (totais.get(filial) ?? 0) + 1)
    }
  }

  return [...totais.entries()]
    .map(([filial, atendimentos]) => ({ filial, atendimentos }))
    .sort((a, b) => b.atendimentos - a.atendimentos ||
      a.filial.localeCompare(b.filial, 'pt-BR', { numeric: true }))
    .slice(0, Math.max(0, limite))
}

export function porHora(lista: Atendimento[]): IndicadorHora[] {
  const totais = new Map<number, number>()

  for (const atendimento of lista) {
    if (atendimento.horario === '00:00') continue
    const horaValida = /^([01]\d|2[0-3]):[0-5]\d$/.exec(atendimento.horario)
    if (!horaValida) continue

    const hora = Number(horaValida[1])
    totais.set(hora, (totais.get(hora) ?? 0) + 1)
  }

  if (totais.size === 0) return []

  return Array.from({ length: 24 }, (_, hora) => ({
    hora: String(hora).padStart(2, '0'),
    atendimentos: totais.get(hora) ?? 0,
  }))
}
