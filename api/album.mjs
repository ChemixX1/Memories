import { db, checked, categories, tableFor } from '../server/db.mjs'
import { enterWithPattern } from '../server/devices.mjs'
import { requireValue, verify, clientId, openSession, closeSession, limit, keyOf, session, route, json, bodyOf } from '../server/access.mjs'

async function checkAccess(field, value, scope) {
  const row = await checked(db().from('album_access').select(field).eq('id',1).single())
  requireValue(await verify(value,row[field]),field==='pin_hash'?403:401)
  await checked(db().from('album_limits').delete().eq('scope',scope))
}

export default route(async (req,res)=>{
  const {action,username,password,pin,category,pattern,device}=await bodyOf(req)
  if (action==='login') {
    requireValue([username,password].every(t=>typeof t==='string' && t.length>0 && t.length<=160))
    const scope='login:'+clientId(req)
    await limit(scope,8,600)
    await limit('account',50,600)
    await checkAccess('login_hash',keyOf(username,password),scope)
    await openSession(req,res)
    return json(res,{ok:true})
  }
  if (action==='pattern') {
    const {status,wait}=await enterWithPattern(res,pattern,device)
    return json(res,{ok:status===200,wait},status)
  }
  if (action==='logout') {
    await closeSession(req,res)
    return json(res,{ok:true})
  }
  if(action==='list') requireValue(category==='Inicio' || categories.includes(category))
  const user = await session(req,action==='list' && category==='Prohibidos')
  if (action==='unlock' || action==='lock') {
    let until=null
    if(action==='unlock') {
      requireValue(typeof pin==='string' && /^\d{6}$/.test(pin))
      await limit('pin',5,600)
      await checkAccess('pin_hash',pin,'pin')
      until = new Date(Math.min(user.expires,Date.now()+600000)).toISOString()
    }
    await checked(db().from('album_sessions').update({unlocked_until:until}).eq('digest',user.id).select('digest').single())
    return json(res,{until})
  }
  requireValue(action==='list')
  // Inicio consulta únicamente la tabla normal, nunca la colección protegida.
  const query = db().from(tableFor(category)).select('id,asset,category,kind,width,height,title,subtitle,note,tag,captured,mat')
  if (category !== 'Inicio') query.eq('category',category)
  await limit('list:'+user.id,120,60)
  const rows = await checked(query.order('created_at',{ascending:false}).limit(1000))
  json(res,{rows,expires:user.expires,unlocked:user.unlocked})
})
