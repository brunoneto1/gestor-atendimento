import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import {
  atualizarAtendimento as atualizarAtendimentoNaApi,
  criarAtendimento,
  excluirAtendimento,
  listarAtendimentos,
} from '../lib/atendimentosApi'
import type { Atendimento } from '../types'

type AtendimentosContextValue = {
  atendimentos: Atendimento[]
  loading: boolean
  erro: string | null
  carregarAtendimentos: () => Promise<void>
  adicionarAtendimento: (atendimento: Atendimento) => Promise<string | null>
  atualizarAtendimento: (atendimento: Atendimento) => Promise<string | null>
  removerAtendimento: (id: number) => Promise<string | null>
}

const AtendimentosContext = createContext<AtendimentosContextValue | null>(null)

function mensagemDoErro(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

export function AtendimentosProvider({ children }: { children: ReactNode }) {
  const [atendimentos, setAtendimentos] = useState<Atendimento[]>([])
  const [loading, setLoading] = useState(true)
  const [erro, setErro] = useState<string | null>(null)

  const carregarAtendimentos = useCallback(async () => {
    setLoading(true)
    setErro(null)

    try {
      setAtendimentos(await listarAtendimentos())
    } catch (error) {
      setErro(mensagemDoErro(error, 'Não foi possível carregar os atendimentos.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let ativo = true

    void listarAtendimentos()
      .then((dados) => {
        if (ativo) setAtendimentos(dados)
      })
      .catch((error: unknown) => {
        if (ativo) {
          setErro(mensagemDoErro(error, 'Não foi possível carregar os atendimentos.'))
        }
      })
      .finally(() => {
        if (ativo) setLoading(false)
      })

    return () => {
      ativo = false
    }
  }, [])

  const adicionarAtendimento = useCallback(async (atendimento: Atendimento) => {
    try {
      const criado = await criarAtendimento(atendimento)
      setAtendimentos((anteriores) => [criado, ...anteriores])
      return null
    } catch (error) {
      return mensagemDoErro(error, 'Não foi possível salvar o atendimento.')
    }
  }, [])

  const atualizarAtendimento = useCallback(async (atendimento: Atendimento) => {
    try {
      const atualizado = await atualizarAtendimentoNaApi(atendimento)
      setAtendimentos((anteriores) =>
        anteriores.map((anterior) => anterior.id === atualizado.id ? atualizado : anterior),
      )
      return null
    } catch (error) {
      return mensagemDoErro(error, 'Não foi possível atualizar o atendimento.')
    }
  }, [])

  const removerAtendimento = useCallback(async (id: number) => {
    try {
      await excluirAtendimento(id)
      setAtendimentos((anteriores) => anteriores.filter((atendimento) => atendimento.id !== id))
      return null
    } catch (error) {
      return mensagemDoErro(error, 'Não foi possível excluir o atendimento.')
    }
  }, [])

  return (
    <AtendimentosContext.Provider
      value={{
        atendimentos,
        loading,
        erro,
        carregarAtendimentos,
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
