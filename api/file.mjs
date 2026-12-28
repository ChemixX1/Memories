import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { requireValue, route, session } from '../server/access.mjs'

const covers=['logo.webp','fondo.webp','mobile.webp']
const asset=/^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}\.(?:thumb\.webp|webp|mp4)$/

export default route(async (req,res)=>{
  requireValue(req.method==='GET'||req.method==='HEAD',405)
  const query=new URL(req.url,'http://localhost').searchParams
  const zone=query.get('zone')
  const name=query.get('name')
  requireValue(['recuerdos','prohibidos','portada'].includes(zone))
  if(zone==='portada') requireValue(covers.includes(name),404)
  else {
    await session(req,zone==='prohibidos')
    requireValue(asset.test(name),404)
  }
  const headers={apikey:process.env.SUPABASE_SECRET_KEY}
  if(req.headers.range) {
    requireValue(/^bytes=\d{1,12}-\d{0,12}$/.test(req.headers.range),416)
    headers.Range=req.headers.range
  }
  if (res.destroyed) return
  const controller=new AbortController()
  res.once('close',()=>{ if (!res.writableFinished) controller.abort() })
  const upstream=await fetch(process.env.SUPABASE_URL+'/storage/v1/object/authenticated/album-'+zone+'/'+name,
    {headers,method:req.method,redirect:'error',signal:controller.signal})
  requireValue(upstream.ok,upstream.status===416?416:404)
  if (zone==='portada') res.setHeader('Cache-Control','public, max-age=3600, s-maxage=86400')
  for(const k of ['content-length','content-range','accept-ranges']) {
    if (upstream.headers.has(k)) res.setHeader(k,upstream.headers.get(k))
  }
  res.setHeader('Content-Type',name.endsWith('.mp4')?'video/mp4':'image/webp')
  res.statusCode=upstream.status
  if(req.method==='HEAD') return res.end()
  await pipeline(Readable.fromWeb(upstream.body),res)
})
