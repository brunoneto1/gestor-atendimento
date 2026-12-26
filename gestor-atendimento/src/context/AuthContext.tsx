import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { obterMeuPerfil, type PerfilUsuario } from '../lib/perfisApi'
import { supabase } from '../lib/supabase'

type AuthContextValue = {
  session: Session | null
  loading: boolean
  error: string | null
  perfil: PerfilUsuario | null
  ehAdmin: boolean
  perfilLoading: boolean
  perfilErro: string | null
  retrySession: () => Promise<void>
  retryProfile: () => void
  signIn: (email: string, password: string) => Promise<string | null>
  signInWithGoogle: (destination: string) => Promise<string | null>
  signOut: () => Promise<string | null>
}

export const GOOGLE_AUTH_DESTINATION_KEY = 'google-auth-destination'

const AuthContext = createContext<AuthContextValue | null>(null)

function limparDestinoGoogle() {
  try {
    sessionStorage.removeItem(GOOGLE_AUTH_DESTINATION_KEY)
    return null
  } catch {
    return 'Não foi possível limpar o destino salvo para o login com Google.'
  }
}

function messageFromError(error: unknown, fallback: string) {
  if (error instanceof Error) return error.message
  if (
    typeof error === 'object' &&
    error !== null &&
    'message' in error &&
    typeof error.message === 'string'
  ) {
    return error.message
  }
  return fallback
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [perfil, setPerfil] = useState<PerfilUsuario | null>(null)
  const [perfilLoading, setPerfilLoading] = useState(false)
  const [perfilErro, setPerfilErro] = useState<string | null>(null)
  const [perfilRetry, setPerfilRetry] = useState(0)
  const authRevision = useRef(0)
  const sessionUserId = useRef<string | null>(null)

  const atualizarSessao = useCallback((nextSession: Session | null) => {
    const nextUserId = nextSession?.user.id ?? null
    if (sessionUserId.current !== nextUserId) {
      sessionUserId.current = nextUserId
      setPerfil(null)
      setPerfilErro(null)
      setPerfilLoading(Boolean(nextUserId))
    }
    setSession(nextSession)
  }, [])

  const carregarSessao = useCallback(async () => {
    const revisionAtStart = authRevision.current

    try {
      const { data, error: sessionError } = await supabase.auth.getSession()
      if (sessionError) throw sessionError
      if (authRevision.current !== revisionAtStart) return

      atualizarSessao(data.session)
      setError(null)
    } catch (sessionLoadError) {
      if (authRevision.current === revisionAtStart) {
        setError(messageFromError(sessionLoadError, 'Não foi possível confirmar a sessão.'))
      }
    } finally {
      if (authRevision.current === revisionAtStart) setLoading(false)
    }
  }, [atualizarSessao])

  useEffect(() => {
    let active = true
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      authRevision.current += 1
      if (!active) return

      atualizarSessao(nextSession)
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

        atualizarSessao(data.session)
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
  }, [atualizarSessao, carregarSessao])

  useEffect(() => {
    let active = true

    if (!session?.user.id) return

    void obterMeuPerfil()
      .then((meuPerfil) => {
        if (active) setPerfil(meuPerfil)
      })
      .catch((profileLoadError: unknown) => {
        if (active) {
          setPerfilErro(messageFromError(profileLoadError, 'Não foi possível carregar seu perfil.'))
        }
      })
      .finally(() => {
        if (active) setPerfilLoading(false)
      })

    return () => {
      active = false
    }
  }, [session?.user.id, perfilRetry])

  const retrySession = useCallback(async () => {
    setLoading(true)
    setError(null)
    await carregarSessao()
  }, [carregarSessao])

  const retryProfile = useCallback(() => {
    setPerfilLoading(true)
    setPerfilErro(null)
    setPerfilRetry((retry) => retry + 1)
  }, [])

  const signIn = useCallback(async (email: string, password: string) => {
    try {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      })
      if (signInError) return signInError.message
      if (!data.session) return 'O Supabase não retornou uma sessão válida.'

      authRevision.current += 1
      atualizarSessao(data.session)
      setError(null)
      setLoading(false)
      return null
    } catch (signInError) {
      return messageFromError(signInError, 'Não foi possível entrar na conta.')
    }
  }, [atualizarSessao])

  const signInWithGoogle = useCallback(async (destination: string) => {
    try {
      sessionStorage.setItem(GOOGLE_AUTH_DESTINATION_KEY, destination)
      const { error: signInError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/login`,
          queryParams: { prompt: 'select_account' },
        },
      })

      if (signInError) {
        const erroLimpeza = limparDestinoGoogle()
        return erroLimpeza ? `${signInError.message} ${erroLimpeza}` : signInError.message
      }

      return null
    } catch (signInError) {
      const mensagem = messageFromError(signInError, 'Não foi possível entrar com o Google.')
      const erroLimpeza = limparDestinoGoogle()
      return erroLimpeza ? `${mensagem} ${erroLimpeza}` : mensagem
    }
  }, [])

  const signOut = useCallback(async () => {
    try {
      const { error: signOutError } = await supabase.auth.signOut()
      if (signOutError) return signOutError.message

      authRevision.current += 1
      atualizarSessao(null)
      return null
    } catch (signOutError) {
      return messageFromError(signOutError, 'Não foi possível sair da conta.')
    }
  }, [atualizarSessao])

  return (
    <AuthContext.Provider
      value={{
        session,
        loading,
        error,
        perfil,
        ehAdmin: perfil?.papel === 'admin',
        perfilLoading,
        perfilErro,
        retrySession,
        retryProfile,
        signIn,
        signInWithGoogle,
        signOut,
      }}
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
