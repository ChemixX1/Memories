// Isolated in-memory Storage + PostgREST stub. Never loads a production env file.
import { createServer } from 'node:http'
import { randomBytes, randomUUID } from 'node:crypto'
import sharp from 'sharp'
import { serve } from '../scripts/dev.mjs'
import { keyOf,verifier } from '../server/access.mjs'

process.env.SUPABASE_URL='http://127.0.0.1:4784'
process.env.SUPABASE_SECRET_KEY=randomBytes(24).toString('hex')
process.env.MEMORIES_PEPPER=randomBytes(32).toString('hex')
const identity={name:randomUUID(),word:randomUUID(),digits:String(Math.floor(Math.random()*1000000)).padStart(6,'0')}
const access={login_hash:await verifier(keyOf(identity.name,identity.word)),pin_hash:await verifier(identity.digits)}
const sessions=new Map(), counters=new Map(), objects=new Map()
const rows=['Aventuras','Momentos Graciosos','Amorcitos','Prohibidos'].map((category,i)=>({
  category,id:randomUUID(),asset:randomUUID(),kind:i===1 ? 'video':'photo',title:'Prueba '+i,note:'Texto '+i,mat:'classic',width:320,height:400
}))
const image=await sharp({create:{width:320,height:400,channels:3,background:'#456789'}}).webp().toBuffer()
const storage = createServer(async(req,res)=>{
  const url=new URL(req.url,process.env.SUPABASE_URL)
  const path=url.pathname
  const send=(value,status=200)=>{
    res.writeHead(status,{'content-type':'application/json'})
    res.end(JSON.stringify(value))
  }
  res.setHeader('access-control-allow-origin','http://127.0.0.1:4783')
  res.setHeader('access-control-allow-methods','PUT, OPTIONS')
  res.setHeader('access-control-allow-headers','Content-Type')
  if(req.method==='OPTIONS') return send({})
  if(path==='/identity') return send(identity)
  const chunks=[]
  for await (const chunk of req) chunks.push(chunk)
  const raw=Buffer.concat(chunks)
  if(path.startsWith('/storage/v1/object/')) {
    const name=path.split('/').at(-1)
    if(path.includes('/list/')) return send([])
    if(path.includes('/upload/sign/') && req.method==='POST') return send({url:'/object/upload/sign/album-pendientes/'+name+'?token=fixture'})
    if(['POST','PUT'].includes(req.method)) { objects.set(name,raw); return send({Key:name}) }
    if(req.method==='DELETE') return send([])
    res.setHeader('Content-Type','image/webp')
    return res.end(objects.get(name)||image)
  }
  const data=raw.length ? JSON.parse(raw) : {}
  const eq=k=>url.searchParams.get(k)?.slice(3)
  switch(path) {
    case '/rest/v1/album_access': return send(access)
    case '/rest/v1/rpc/album_attempt':
      counters.set(data.bucket,(counters.get(data.bucket)||0)+1)
      return send(counters.get(data.bucket)<=data.maximum)
    case '/rest/v1/album_limits': counters.delete(eq('scope')); return send({})
    case '/rest/v1/album_sessions': {
      const s=sessions.get(eq('digest'))
      if(req.method==='POST') sessions.set(data.digest,{...data,expires_at:new Date(Date.now()+3600000).toISOString()})
      if(req.method==='DELETE') sessions.delete(eq('digest'))
      if(req.method==='PATCH') Object.assign(s,data)
      if(req.method==='GET') return send(s?[s]:[])
      return send(s||{})
    }
    case '/rest/v1/recuerdos':
    case '/rest/v1/prohibidos':
      if(req.method==='POST') {rows.unshift({id:randomUUID(),...data});return send({})}
      return send(rows.filter(r=> (r.category==='Prohibidos') === path.endsWith('/prohibidos')
        && (!eq('category') || r.category===eq('category'))))
    default: return send({},404)
  }
})
export default async function setup() {
  storage.listen(4784,'127.0.0.1')
  const app=await serve(4783,true)
  return async () => {
    storage.close()
    storage.closeAllConnections()
    app.httpServer.close()
    app.httpServer.closeAllConnections()
  }
}
