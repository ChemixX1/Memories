import { randomBytes } from 'node:crypto'
import { checked, db } from './db.mjs'
import { cookie, digest, requireValue, sign } from './access.mjs'

// Basta un HMAC rápido: para probar un patrón hace falta la clave aleatoria de
// 256 bits del teléfono, y sin MEMORIES_PEPPER el valor guardado no se puede atacar.
export const patternHash = pattern => sign(JSON.stringify(['patron',pattern]))
export const validPattern = value => typeof value==='string' && /^[0-8](-[0-8]){5,8}$/.test(value)
  && new Set(value.split('-')).size===value.split('-').length

/** Entra con el patrón, o consulta el bloqueo si no se envía. Todo ocurre en `album_enter`. */
export async function enterWithPattern(res, pattern, device) {
  requireValue((pattern===undefined || validPattern(pattern))
    && typeof device==='string' && /^[0-9a-f]{64}$/.test(device))
  const token=randomBytes(32).toString('hex')
  const result=await checked(db().rpc('album_enter',{
    p_device:digest(device), p_pattern:pattern ? patternHash(pattern) : null, p_session:digest(token)
  }))
  if(pattern && result.status===200) cookie(res,token,43200)
  return result
}
