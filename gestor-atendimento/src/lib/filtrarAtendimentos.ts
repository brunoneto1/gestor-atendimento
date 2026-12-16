import type { Atendimento } from '../types'
import { MOTIVOS_ATENDIMENTO } from './atendimentoOptions'

export type Filtros = {
  busca: string
  dataInicial: string
  dataFinal: string
  filial: string
  atendente: string
  motivo: string
}

export const FILTRO_SEM_FILIAL = '__sem_filial__'

function normalizarTexto(valor: string) {
  return valor
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR')
}

export function filtrarAtendimentos(lista: Atendimento[], filtros: Filtros) {
  const termo = normalizarTexto(filtros.busca.trim())
  const digitosDoTermo = filtros.busca.replace(/\D/g, '')
  const intervaloValido = !(
    filtros.dataInicial &&
    filtros.dataFinal &&
    filtros.dataInicial > filtros.dataFinal
  )

  return lista.filter((atendimento) => {
    if (
      intervaloValido &&
      ((filtros.dataInicial && atendimento.data < filtros.dataInicial) ||
        (filtros.dataFinal && atendimento.data > filtros.dataFinal))
    ) {
      return false
    }

    if (filtros.filial) {
      const filiaisDoRegistro = atendimento.filial
        .split('/')
        .map((filial) => filial.trim())
        .filter(Boolean)

      if (filtros.filial === FILTRO_SEM_FILIAL) {
        if (filiaisDoRegistro.length > 0) return false
      } else if (!filiaisDoRegistro.includes(filtros.filial)) {
        return false
      }
    }

    if (
      filtros.atendente &&
      normalizarTexto(atendimento.atendente) !== normalizarTexto(filtros.atendente)
    ) {
      return false
    }
    if (filtros.motivo && normalizarTexto(atendimento.motivo) !== normalizarTexto(filtros.motivo)) {
      return false
    }

    if (termo) {
      const correspondeAoTexto = [
        atendimento.cliente,
        atendimento.atendente,
        atendimento.pedido,
        atendimento.observacoes,
      ].some((campo) => normalizarTexto(campo).includes(termo))
      const correspondeAoTelefone = digitosDoTermo.length > 0 &&
        atendimento.telefone.replace(/\D/g, '').includes(digitosDoTermo)

      if (!correspondeAoTexto && !correspondeAoTelefone) return false
    }

    return true
  })
}

function compararFiliais(a: string, b: string) {
  const numeroA = Number(a)
  const numeroB = Number(b)

  if (Number.isFinite(numeroA) && Number.isFinite(numeroB)) return numeroA - numeroB
  return a.localeCompare(b, 'pt-BR', { numeric: true, sensitivity: 'base' })
}

export function listarOpcoesFilial(lista: Atendimento[]) {
  const filiais = new Set<string>()
  let possuiVazios = false

  lista.forEach((atendimento) => {
    const valores = atendimento.filial.split('/').map((filial) => filial.trim())
    valores.filter(Boolean).forEach((filial) => filiais.add(filial))
    if (valores.every((filial) => !filial)) possuiVazios = true
  })

  const opcoes = Array.from(filiais).sort(compararFiliais)
  if (possuiVazios) opcoes.push(FILTRO_SEM_FILIAL)
  return opcoes
}

export function listarOpcoesAtendente(lista: Atendimento[]) {
  const unicos = new Map<string, string>()

  lista.forEach(({ atendente }) => {
    const nome = atendente.trim()
    if (nome && !unicos.has(normalizarTexto(nome))) {
      unicos.set(normalizarTexto(nome), nome)
    }
  })

  return Array.from(unicos.values()).sort(
    (a, b) => a.localeCompare(b, 'pt-BR', { sensitivity: 'base' }),
  )
}

export function listarOpcoesMotivo(lista: Atendimento[]) {
  const unicos = new Map<string, string>()

  ;[...MOTIVOS_ATENDIMENTO, ...lista.map(({ motivo }) => motivo.trim())].forEach((motivo) => {
    if (motivo && !unicos.has(normalizarTexto(motivo))) {
      unicos.set(normalizarTexto(motivo), motivo)
    }
  })

  return Array.from(unicos.values()).sort(
    (a, b) => a.localeCompare(b, 'pt-BR', { sensitivity: 'base' }),
  )
}
