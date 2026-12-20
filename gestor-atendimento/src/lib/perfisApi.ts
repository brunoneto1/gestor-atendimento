import { supabase } from './supabase'

export type PapelUsuario = 'admin' | 'leitor'

export type PerfilUsuario = {
  papel: PapelUsuario
  filiais: string[]
}

export async function obterMeuPerfil(): Promise<PerfilUsuario | null> {
  const { data, error } = await supabase
    .from('perfis')
    .select('papel, filiais')
    .maybeSingle()

  if (error) {
    throw new Error(`Não foi possível carregar seu perfil: ${error.message}`)
  }

  if (!data) return null

  if (
    (data.papel !== 'admin' && data.papel !== 'leitor') ||
    !Array.isArray(data.filiais) ||
    !data.filiais.every((filial) => typeof filial === 'string')
  ) {
    throw new Error('Os dados do seu perfil estão inválidos.')
  }

  return {
    papel: data.papel,
    filiais: data.filiais,
  }
}
