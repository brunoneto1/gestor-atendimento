import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'

type AuthContextValue = {
  session: Session | null
  loading: boolean
  error: string | null
  retrySession: () => Promise<void>
  signIn: (email: string, password: string) => Promise<string | null>
  signOut: () => Promise<string | null>
}

const AuthContext = createContext<AuthContextValue | null>(null)

function messageFromError(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const authRevision = useRef(0)

  const carregarSessao = useCallback(async () => {
    const revisionAtStart = authRevision.current

    try {
      const { data, error: sessionError } = await supabase.auth.getSession()
      if (sessionError) throw sessionError
      if (authRevision.current !== revisionAtStart) return

      setSession(data.session)
      setError(null)
    } catch (sessionLoadError) {
      if (authRevision.current === revisionAtStart) {
        setError(messageFromError(sessionLoadError, 'Não foi possível confirmar a sessão.'))
      }
    } finally {
      if (authRevision.current === revisionAtStart) setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      authRevision.current += 1
      if (!active) return

      setSession(nextSession)
      setError(null)
      setLoading(false)
    })

    const revisionAtStart = authRevision.current
    void supabase.auth.getSession()
      .then(({ data, error: sessionError }) => {
        if (!active || authRevision.current !== revisionAtStart) return
        if (sessionError) {
          setError(messageFromError(sessionError, 'Não foi possível confirmar a sessão.'))
          return
        }

        setSession(data.session)
        setError(null)
      })
      .catch((sessionLoadError: unknown) => {
        if (active && authRevision.current === revisionAtStart) {
          setError(messageFromError(sessionLoadError, 'Não foi possível confirmar a sessão.'))
        }
      })
      .finally(() => {
        if (active && authRevision.current === revisionAtStart) setLoading(false)
      })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [carregarSessao])

  const retrySession = useCallback(async () => {
    setLoading(true)
    setError(null)
    await carregarSessao()
  }, [carregarSessao])

  const signIn = useCallback(async (email: string, password: string) => {
    try {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      })
      if (signInError) return signInError.message
      if (!data.session) return 'O Supabase não retornou uma sessão válida.'

      authRevision.current += 1
      setSession(data.session)
      setError(null)
      setLoading(false)
      return null
    } catch (signInError) {
      return messageFromError(signInError, 'Não foi possível entrar na conta.')
    }
  }, [])

  const signOut = useCallback(async () => {
    try {
      const { error: signOutError } = await supabase.auth.signOut()
      if (signOutError) return signOutError.message

      authRevision.current += 1
      setSession(null)
      return null
    } catch (signOutError) {
      return messageFromError(signOutError, 'Não foi possível sair da conta.')
    }
  }, [])

  return (
    <AuthContext.Provider
      value={{ session, loading, error, retrySession, signIn, signOut }}
    >
      {children}
    </AuthContext.Provider>
  )
}

// Keep the auth hook alongside its provider as part of this module's public API.
// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth deve ser usado dentro de AuthProvider.')
  return context
}
