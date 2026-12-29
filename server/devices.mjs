import { checked, db } from './db.mjs'
import { clientId, digest, limit, requireValue, verify } from './access.mjs'

export const patternKey = pattern => JSON.stringify(['patron',pattern])
export const validPattern = value => typeof value==='string' && /^[0-8](-[0-8]){5,8}$/.test(value)
  && new Set(value.split('-')).size===value.split('-').length

/** Exige el patrón y el teléfono. Un patrón libre queda atado al primero que lo acierta. */
export async function checkDevice(req, pattern, device) {
  requireValue(validPattern(pattern) && typeof device==='string' && /^[0-9a-f]{64}$/.test(device))
  await limit('device-ip:'+clientId(req),20,600)
  const id=digest(device)
  const rows=await checked(db().from('album_devices').select('slot,pattern_hash,device_hash').order('slot'))
  const own=rows.find(row=>row.device_hash===id)
  const candidates=own ? [own] : rows.filter(row=>!row.device_hash)
  // Con los dos teléfonos vinculados no se comprueba el patrón de ningún otro.
  requireValue(candidates.length,403)
  // Los intentos de teléfonos desconocidos no bloquean a los ya vinculados.
  const scope=own ? 'device:'+own.slot : 'device:new'
  await limit(scope,10,own ? 600 : 3600)
  let match
  for(const row of candidates) if(await verify(patternKey(pattern),row.pattern_hash)) match=row
  requireValue(match,401)
  if(!own) {
    const bound=await checked(db().from('album_devices')
      .update({device_hash:id,bound_at:new Date().toISOString()})
      .eq('slot',match.slot).is('device_hash',null).select('slot').maybeSingle())
    requireValue(bound,403)
  }
  await checked(db().from('album_limits').delete().eq('scope',scope))
}
