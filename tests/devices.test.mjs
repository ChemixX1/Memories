import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { randomBytes } from 'node:crypto'
import { enterWithPattern, patternHash, validPattern } from '../server/devices.mjs'

process.env.MEMORIES_PEPPER=randomBytes(32).toString('hex')
process.env.SUPABASE_SECRET_KEY='prueba'

test('Solo entrega la sesión con el patrón aceptado y no envía datos en claro',async t=>{
  const pattern='0-1-2-5-8-7', device=randomBytes(32).toString('hex')
  let answer, sent
  const api=createServer(async(req,res)=>{
    sent=''
    for await(const chunk of req) sent+=chunk
    res.writeHead(200,{'content-type':'application/json'})
    res.end(JSON.stringify(answer))
  })
  await new Promise(done=>api.listen(0,'127.0.0.1',done))
  t.after(()=>{api.close();api.closeAllConnections()})
  process.env.SUPABASE_URL='http://127.0.0.1:'+api.address().port
  const enter=async value=>{
    let cookie
    const result=await enterWithPattern({setHeader:(_,text)=>{cookie=text}},value,device)
    return {...result,cookie}
  }
  answer={status:200}
  assert.match((await enter(pattern)).cookie,/^memories=[0-9a-f]{64};/)
  assert.ok(!sent.includes(device) && !sent.includes(pattern))
  assert.equal(JSON.parse(sent).p_pattern,patternHash(pattern))
  assert.equal((await enter()).cookie,undefined)
  assert.equal(JSON.parse(sent).p_pattern,null)
  for(answer of [{status:401},{status:403},{status:429,wait:300}]) assert.deepEqual(await enter(pattern),{...answer,cookie:undefined})
  await assert.rejects(enter('0-1-2'),e=>e.status===400)
})
test('El patrón exige seis puntos distintos',()=>{
  assert.ok(validPattern('0-1-2-5-8-7'))
  for(const value of ['0-1-2-5-8','0-1-2-5-8-8','0-1-2-5-8-9','012587',null]) assert.ok(!validPattern(value))
})
