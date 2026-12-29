import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { randomBytes } from 'node:crypto'
import { verifier } from '../server/access.mjs'
import { checkDevice, patternKey, validPattern } from '../server/devices.mjs'

process.env.MEMORIES_PEPPER=randomBytes(32).toString('hex')
process.env.SUPABASE_SECRET_KEY='prueba'

test('Cada patrón queda atado a un teléfono y no entra un tercero',async t=>{
  const first='0-1-2-5-8-7', second='6-3-0-4-8-5'
  const rows=[]
  for(const [i,pattern] of [first,second].entries())
    rows.push({slot:i+1,pattern_hash:await verifier(patternKey(pattern)),device_hash:null})
  const counters=new Map()
  const api=createServer(async(req,res)=>{
    const url=new URL(req.url,'http://local')
    let raw=''
    for await(const chunk of req) raw+=chunk
    const data=raw ? JSON.parse(raw) : {}
    const send=value=>{res.writeHead(200,{'content-type':'application/json'});res.end(JSON.stringify(value))}
    if(url.pathname.endsWith('album_attempt')) {
      counters.set(data.bucket,(counters.get(data.bucket)||0)+1)
      return send(counters.get(data.bucket)<=data.maximum)
    }
    if(url.pathname.endsWith('album_limits')) {counters.delete(url.searchParams.get('scope').slice(3));return send([])}
    if(req.method==='PATCH') {
      const row=rows.find(r=>'eq.'+r.slot===url.searchParams.get('slot') && r.device_hash===null)
      if(row) Object.assign(row,data)
      return send(row ? [{slot:row.slot}] : [])
    }
    return send(rows)
  })
  await new Promise(done=>api.listen(0,'127.0.0.1',done))
  t.after(()=>{api.close();api.closeAllConnections()})
  process.env.SUPABASE_URL='http://127.0.0.1:'+api.address().port
  const enter=(pattern,device)=>checkDevice({headers:{},socket:{remoteAddress:randomBytes(4).toString('hex')}},pattern,device)
  const status=code=>error=>error.status===code
  const [mine,hers,other]=[1,2,3].map(()=>randomBytes(32).toString('hex'))

  await assert.rejects(enter('0-1-2-5-8-6',mine),status(401))
  await enter(first,mine)
  await enter(first,mine)
  await assert.rejects(enter(second,mine),status(401))
  await assert.rejects(enter(first,hers),status(401))
  await enter(second,hers)
  await assert.rejects(enter(first,other),status(403))
  await assert.rejects(enter(second,other),status(403))
  for(let i=0;i<9;i++) await assert.rejects(enter('0-1-2-5-8-6',mine),status(401))
  await assert.rejects(enter('0-1-2-5-8-6',mine),e=>[401,429].includes(e.status))
  await assert.rejects(enter(first,mine),status(429))
  await enter(second,hers)
})
test('El patrón exige seis puntos distintos',()=>{
  assert.ok(validPattern('0-1-2-5-8-7'))
  for(const value of ['0-1-2-5-8','0-1-2-5-8-8','0-1-2-5-8-9','012587',null]) assert.ok(!validPattern(value))
})
