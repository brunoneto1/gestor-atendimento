import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import {
  atualizarAtendimento as atualizarAtendimentoNaApi,
  criarAtendimento,
  ErroGravacaoAtendimento,
  excluirAtendimento,
  listarAtendimentos,
  type PeriodoAtendimentos,
} from '../lib/atendimentosApi'
import type { Atendimento } from '../types'
import { useAuth } from './AuthContext'

type AtendimentosContextValue = {
  atendimentos: Atendimento[]
  periodoCarregado: PeriodoAtendimentos | null
  loading: boolean
  erro: string | null
  carregarPeriodo: (periodo: PeriodoAtendimentos, atrasoMs?: number) => Promise<void>
  adicionarAtendimento: (atendimento: Atendimento) => Promise<string | null>
  atualizarAtendimento: (atendimento: Atendimento) => Promise<string | null>
  removerAtendimento: (id: number) => Promise<string | null>
}

const AtendimentosContext = createContext<AtendimentosContextValue | null>(null)

function mensagemDoErro(error: unknown, fallback: string, ehAdmin = true) {
  if (
    !ehAdmin &&
    error instanceof ErroGravacaoAtendimento &&
    (error.code === '42501' || error.code === 'PGRST116')
  ) {
    return 'Você não tem permissão para esta ação.'
  }
  return error instanceof Error ? error.message : fallback
}

function pertenceAoPeriodo(atendimento: Atendimento, periodo: PeriodoAtendimentos) {
  return (!periodo.dataInicial || atendimento.data >= periodo.dataInicial) &&
    (!periodo.dataFinal || atendimento.data <= periodo.dataFinal)
}

export function AtendimentosProvider({ children }: { children: ReactNode }) {
  const { ehAdmin } = useAuth()
  const [atendimentos, setAtendimentos] = useState<Atendimento[]>([])
  const [loading, setLoading] = useState(true)
  const [erro, setErro] = useState<string | null>(null)
  const [periodoCarregado, setPeriodoCarregado] = useState<PeriodoAtendimentos | null>(null)
  const periodoCarregadoRef = useRef<PeriodoAtendimentos | null>(null)
  const requisicaoAtual = useRef(0)

  const carregarPeriodo = useCallback(async (
    periodo: PeriodoAtendimentos,
    atrasoMs = 0,
  ) => {
    const requisicao = ++requisicaoAtual.current
    const periodoRequisitado = { ...periodo }

    if (
      periodoRequisitado.dataInicial &&
      periodoRequisitado.dataFinal &&
      periodoRequisitado.dataInicial > periodoRequisitado.dataFinal
    ) {
      setLoading(false)
      setErro(null)
      return
    }

    setLoading(true)
    setErro(null)

    if (atrasoMs > 0) {
      await new Promise<void>((resolve) => window.setTimeout(resolve, atrasoMs))
    }
    if (requisicao !== requisicaoAtual.current) return

    try {
      const dados = await listarAtendimentos(periodoRequisitado)
      if (requisicao === requisicaoAtual.current) {
        periodoCarregadoRef.current = periodoRequisitado
        setPeriodoCarregado(periodoRequisitado)
        setAtendimentos(dados)
      }
    } catch (error) {
      if (requisicao === requisicaoAtual.current) {
        setErro(mensagemDoErro(error, 'Não foi possível carregar os atendimentos.'))
      }
    } finally {
      if (requisicao === requisicaoAtual.current) setLoading(false)
    }
  }, [])

  const adicionarAtendimento = useCallback(async (atendimento: Atendimento) => {
    try {
      const criado = await criarAtendimento(atendimento)
      const periodo = periodoCarregadoRef.current
      if (periodo && pertenceAoPeriodo(criado, periodo)) {
        setAtendimentos((anteriores) => [criado, ...anteriores])
      }
      return null
    } catch (error) {
      return mensagemDoErro(error, 'Não foi possível salvar o atendimento.', ehAdmin)
    }
  }, [ehAdmin])

  const atualizarAtendimento = useCallback(async (atendimento: Atendimento) => {
    try {
      const atualizado = await atualizarAtendimentoNaApi(atendimento)
      const periodo = periodoCarregadoRef.current
      setAtendimentos((anteriores) => {
        if (!periodo || !anteriores.some((anterior) => anterior.id === atualizado.id)) {
          return anteriores
        }

        return pertenceAoPeriodo(atualizado, periodo)
          ? anteriores.map((anterior) => anterior.id === atualizado.id ? atualizado : anterior)
          : anteriores.filter((anterior) => anterior.id !== atualizado.id)
      })
      return null
    } catch (error) {
      return mensagemDoErro(error, 'Não foi possível atualizar o atendimento.', ehAdmin)
    }
  }, [ehAdmin])

  const removerAtendimento = useCallback(async (id: number) => {
    try {
      await excluirAtendimento(id)
      setAtendimentos((anteriores) => anteriores.filter((atendimento) => atendimento.id !== id))
      return null
    } catch (error) {
      return mensagemDoErro(error, 'Não foi possível excluir o atendimento.', ehAdmin)
    }
  }, [ehAdmin])

  return (
    <AtendimentosContext.Provider
      value={{
        atendimentos,
        periodoCarregado,
        loading,
        erro,
        carregarPeriodo,
        adicionarAtendimento,
        atualizarAtendimento,
        removerAtendimento,
      }}
    >
      {children}
    </AtendimentosContext.Provider>
  )
}

// Keep the context hook alongside its provider as part of this module's public API.
// eslint-disable-next-line react-refresh/only-export-components
export function useAtendimentos() {
  const context = useContext(AtendimentosContext)

  if (!context) {
    throw new Error('useAtendimentos deve ser usado dentro de AtendimentosProvider.')
  }

  return context
}
