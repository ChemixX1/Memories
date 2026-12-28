import { createClient } from '@supabase/supabase-js'

let connection
export function db() {
  return connection ??= createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
    auth:{persistSession:false, autoRefreshToken:false, detectSessionInUrl:false}
  })
}

export async function checked(result) {
  const {data, error} = await result
  if (error) throw new Error('Supabase: ' + (error.code || error.status || 'request failed'))
  return data
}

export const categories = ['Aventuras', 'Momentos Graciosos', 'Amorcitos', 'Prohibidos']
export const tableFor = category => category === 'Prohibidos' ? 'prohibidos' : 'recuerdos'
export const bucketFor = category => 'album-' + tableFor(category)
