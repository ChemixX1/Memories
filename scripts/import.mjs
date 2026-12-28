import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { db, checked, bucketFor, tableFor, categories } from '../server/db.mjs'

const root = process.argv[2] || 'iamgenevideos'
const out = '.private/album/'
const catalog = JSON.parse(await readFile('.private/metadata.json','utf8'))
const records = []
for (const item of catalog) {
  if (!categories.includes(item.category) || !/^[^/\\]+$/.test(item.fileName)) throw new Error('Catálogo no válido')
  const hash = createHash('sha256').update(await readFile(root+'/'+item.fileName)).digest('hex')
  const info = JSON.parse(await readFile(out+hash+'.json','utf8'))
  records.push({...info,category:item.category,title:item.title,subtitle:item.subtitle,
    note:item.polaroidNote,tag:item.tag,captured:item.capturedDate,mat:item.matDisposition,
    created_at:new Date(Date.now()-(records.length+1)*60000).toISOString()})
}
if (new Set(records.map(r=>r.asset)).size !== records.length) throw new Error('Duplicados en el catálogo')
async function upload(bucket,path,local) {
  const bytes = await readFile(local)
  const contentType = path.endsWith('.mp4') ? 'video/mp4' : 'image/webp'
  for (let retry=0;retry<3;retry++) {
    const {error} = await db().storage.from(bucket).upload(path,bytes,{contentType,upsert:true,cacheControl:'0'})
    if (!error) return
    await new Promise(resolve=>setTimeout(resolve,1000*(retry+1)))
  }
  throw new Error('No se pudo cargar '+path)
}
for (const cover of ['logo.webp','fondo.webp','mobile.webp']) await upload('album-portada',cover,'src/assets/'+cover)
for (const cat of categories) {
  const group = records.filter(r=>r.category===cat)
  if (!group.length) continue
  const jobs = group.flatMap(r=>[r.asset+(r.kind==='photo'?'.webp':'.mp4'),r.asset+'.thumb.webp'])
  for(let i=0;i<jobs.length;i+=5) {
    await Promise.all(jobs.slice(i,i+5).map(path=>upload(bucketFor(cat),path,out+path)))
  }
  await checked(db().from(tableFor(cat)).upsert(group,{onConflict:'asset'}))
  console.log(cat,group.length)
}
