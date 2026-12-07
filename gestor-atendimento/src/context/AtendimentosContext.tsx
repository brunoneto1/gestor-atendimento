import { createContext, useContext, useState, type ReactNode } from 'react'
import type { Atendimento } from '../types'

type AtendimentosContextValue = {
  atendimentos: Atendimento[]
  adicionarAtendimento: (atendimento: Atendimento) => void
}

const AtendimentosContext = createContext<AtendimentosContextValue | null>(null)

export function AtendimentosProvider({ children }: { children: ReactNode }) {
  const [atendimentos, setAtendimentos] = useState<Atendimento[]>([])

  function adicionarAtendimento(atendimento: Atendimento) {
    setAtendimentos((anteriores) => [atendimento, ...anteriores])
  }

  return (
    <AtendimentosContext.Provider value={{ atendimentos, adicionarAtendimento }}>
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
