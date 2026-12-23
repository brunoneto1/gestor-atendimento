import type { Atendimento } from '../types'
import { supabase, type AtendimentoRow } from './supabase'

const TAMANHO_BLOCO = 1000

export type PeriodoAtendimentos = {
  dataInicial?: string
  dataFinal?: string
}

export class ErroGravacaoAtendimento extends Error {
  readonly code: string | null

  constructor(message: string, code: string | null) {
    super(message)
    this.name = 'ErroGravacaoAtendimento'
    this.code = code
  }
}

function mapearAtendimento(row: AtendimentoRow): Atendimento {
  return {
    id: row.id,
    cliente: row.cliente,
    telefone: row.telefone,
    filial: row.filial,
    data: row.data,
    horario: row.horario.slice(0, 5),
    motivo: row.motivo,
    atendente: row.atendente,
    venda: row.venda,
    valor: Number(row.valor),
    valorCancelamento: Number(row.valor_cancelamento ?? 0),
    pedido: row.pedido,
    observacoes: row.observacoes,
  }
}

function mapearDados(atendimento: Atendimento) {
  return {
    cliente: atendimento.cliente,
    telefone: atendimento.telefone,
    filial: atendimento.filial,
    data: atendimento.data,
    horario: `${atendimento.horario}:00`,
    motivo: atendimento.motivo,
    atendente: atendimento.atendente,
    venda: atendimento.venda,
    valor: atendimento.valor,
    valor_cancelamento: atendimento.valorCancelamento,
    pedido: atendimento.pedido,
    observacoes: atendimento.observacoes,
  }
}

export async function listarAtendimentos(
  periodo?: PeriodoAtendimentos,
): Promise<Atendimento[]> {
  let primeiraConsulta = supabase
    .from('atendimentos')
    .select('*', { count: 'exact' })

  if (periodo?.dataInicial) {
    primeiraConsulta = primeiraConsulta.gte('data', periodo.dataInicial)
  }
  if (periodo?.dataFinal) {
    primeiraConsulta = primeiraConsulta.lte('data', periodo.dataFinal)
  }

  const primeiraResposta = await primeiraConsulta
    .order('data', { ascending: false })
    .order('horario', { ascending: false })
    .order('id', { ascending: false })
    .range(0, TAMANHO_BLOCO - 1)

  if (primeiraResposta.error) {
    throw new Error(
      `Não foi possível carregar os atendimentos: ${primeiraResposta.error.message}`,
    )
  }

  if (primeiraResposta.count === null) {
    throw new Error(
      'Não foi possível carregar os atendimentos: não foi possível determinar o total de registros.',
    )
  }

  const atendimentos = [...primeiraResposta.data]
  let blocosCarregados = 1
  let encontrouBlocoVazio = false

  while (atendimentos.length < primeiraResposta.count && blocosCarregados < 100) {
    const inicio = atendimentos.length
    let consulta = supabase
      .from('atendimentos')
      .select('*')

    if (periodo?.dataInicial) {
      consulta = consulta.gte('data', periodo.dataInicial)
    }
    if (periodo?.dataFinal) {
      consulta = consulta.lte('data', periodo.dataFinal)
    }

    const { data, error } = await consulta
      .order('data', { ascending: false })
      .order('horario', { ascending: false })
      .order('id', { ascending: false })
      .range(inicio, inicio + TAMANHO_BLOCO - 1)

    if (error) {
      throw new Error(`Não foi possível carregar os atendimentos: ${error.message}`)
    }

    blocosCarregados++
    if (data.length === 0) {
      encontrouBlocoVazio = true
      break
    }

    atendimentos.push(...data)
  }

  if (
    atendimentos.length < primeiraResposta.count &&
    blocosCarregados === 100 &&
    !encontrouBlocoVazio
  ) {
    throw new Error(
      'Não foi possível carregar os atendimentos: limite de 100 blocos atingido antes de carregar todos os registros.',
    )
  }

  const atendimentosUnicos = new Map<number, AtendimentoRow>()
  for (const atendimento of atendimentos) {
    if (!atendimentosUnicos.has(atendimento.id)) {
      atendimentosUnicos.set(atendimento.id, atendimento)
    }
  }

  return [...atendimentosUnicos.values()].map(mapearAtendimento)
}

export async function criarAtendimento(dados: Atendimento): Promise<Atendimento> {
  const { data, error } = await supabase
    .from('atendimentos')
    .insert(mapearDados(dados))
    .select('*')
    .single()

  if (error) {
    throw new ErroGravacaoAtendimento(
      `Não foi possível salvar o atendimento: ${error.message}`,
      error.code,
    )
  }

  return mapearAtendimento(data)
}

export async function atualizarAtendimento(dados: Atendimento): Promise<Atendimento> {
  const { data, error } = await supabase
    .from('atendimentos')
    .update(mapearDados(dados))
    .eq('id', dados.id)
    .select('*')
    .single()

  if (error) {
    throw new ErroGravacaoAtendimento(
      `Não foi possível atualizar o atendimento: ${error.message}`,
      error.code,
    )
  }

  return mapearAtendimento(data)
}

export async function excluirAtendimento(id: number): Promise<void> {
  const { error } = await supabase
    .from('atendimentos')
    .delete()
    .eq('id', id)
    .select('id')
    .single()

  if (error) {
    throw new ErroGravacaoAtendimento(
      `Não foi possível excluir o atendimento: ${error.message}`,
      error.code,
    )
  }
}
