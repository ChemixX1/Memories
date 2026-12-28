import { readFile } from 'node:fs/promises'
import { checked, db } from '../server/db.mjs'

const buckets = await checked(db().storage.listBuckets())
for (const name of ['album-recuerdos','album-prohibidos','album-pendientes','album-portada']) {
  const existing = buckets.find(b => b.id === name)
  if (existing?.public) throw new Error('Se esperaba un bucket privado')
  if (!existing) await checked(db().storage.createBucket(name,{
    public:false, fileSizeLimit:48*1024**2,
    allowedMimeTypes: name==='album-pendientes' ? ['image/webp','image/jpeg','image/png','video/mp4','video/quicktime'] : ['image/webp','video/mp4']
  }))
}
const access = JSON.parse(await readFile('.private/seed.json','utf8'))
await checked(db().from('album_access').insert(access))
console.log('Almacenamiento privado y credenciales configurados.')
