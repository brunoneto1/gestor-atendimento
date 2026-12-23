import { createClient } from '@supabase/supabase-js'

export type AtendimentoRow = {
  id: number
  cliente: string
  telefone: string
  filial: string
  data: string
  horario: string
  motivo: string
  atendente: string
  venda: boolean
  valor: number | string
  valor_cancelamento: number | string | null
  pedido: string
  observacoes: string
  created_at: string
}

export type PerfilRow = {
  user_id: string
  papel: 'admin' | 'leitor'
  filiais: string[]
}

type AtendimentoInsert = Omit<AtendimentoRow, 'id' | 'created_at' | 'valor' | 'valor_cancelamento'> & {
  valor: number
  valor_cancelamento: number
}

type AtendimentoUpdate = Partial<AtendimentoInsert>

type PerfilInsert = PerfilRow
type PerfilUpdate = Partial<PerfilInsert>

type Database = {
  public: {
    Tables: {
      atendimentos: {
        Row: AtendimentoRow
        Insert: AtendimentoInsert
        Update: AtendimentoUpdate
        Relationships: []
      }
      perfis: {
        Row: PerfilRow
        Insert: PerfilInsert
        Update: PerfilUpdate
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim()
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()

if (!supabaseUrl) {
  throw new Error('VITE_SUPABASE_URL não definida. Configure-a em .env.local.')
}

if (!supabasePublishableKey) {
  throw new Error(
    'VITE_SUPABASE_PUBLISHABLE_KEY não definida. Configure-a em .env.local usando a chave publishable.',
  )
}

export const supabase = createClient<Database>(supabaseUrl, supabasePublishableKey, {
  auth: { flowType: 'pkce' },
})
