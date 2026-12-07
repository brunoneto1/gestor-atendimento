import type { Atendimento } from '../types'
import { supabase, type AtendimentoRow } from './supabase'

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
    pedido: atendimento.pedido,
    observacoes: atendimento.observacoes,
  }
}

export async function listarAtendimentos(): Promise<Atendimento[]> {
  const { data, error } = await supabase
    .from('atendimentos')
    .select('*')
    .order('data', { ascending: false })
    .order('horario', { ascending: false })

  if (error) {
    throw new Error(`Não foi possível carregar os atendimentos: ${error.message}`)
  }

  return data.map(mapearAtendimento)
}

export async function criarAtendimento(dados: Atendimento): Promise<Atendimento> {
  const { data, error } = await supabase
    .from('atendimentos')
    .insert(mapearDados(dados))
    .select('*')
    .single()

  if (error) {
    throw new Error(`Não foi possível salvar o atendimento: ${error.message}`)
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
    throw new Error(`Não foi possível atualizar o atendimento: ${error.message}`)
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
    throw new Error(`Não foi possível excluir o atendimento: ${error.message}`)
  }
}
