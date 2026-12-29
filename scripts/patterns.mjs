// Guarda los patrones sin desvincular los teléfonos, o libera un lugar para vincular otro.
//   node --env-file=.env.local scripts/patterns.mjs            lee "lugar nombre patrón" por entrada estándar
//   node --env-file=.env.local scripts/patterns.mjs --status
//   node --env-file=.env.local scripts/patterns.mjs --free 2
import { checked, db } from '../server/db.mjs'
import { patternHash, validPattern } from '../server/devices.mjs'

const [option,slot]=process.argv.slice(2)
if(option==='--free') {
  if(!['1','2'].includes(slot)) throw new Error('Indica el lugar 1 o 2')
  await checked(db().from('album_devices').update({device_hash:null,bound_at:null}).eq('slot',Number(slot)))
} else if(option!=='--status') {
  let input=''
  for await(const chunk of process.stdin) input+=chunk
  const rows=input.trim().split(/\r?\n/).map(line=>line.trim().split(/\s+/))
  if(rows.some(([place,name,pattern])=>!['1','2'].includes(place) || !name || !validPattern(pattern))
    || new Set(rows.map(row=>row[2])).size!==rows.length) throw new Error('Datos no válidos')
  for(const [place,name,pattern] of rows) await checked(db().from('album_devices').upsert({
    slot:Number(place),name,pattern_hash:patternHash(pattern)
  }))
}
for(const row of await checked(db().from('album_devices').select('slot,name,bound_at').order('slot')))
  console.log(row.slot,row.name,row.bound_at ? 'vinculado' : 'libre')
