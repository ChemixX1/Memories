import { createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { checked, db } from './db.mjs'

export class HttpError extends Error {
  constructor(status) { super('Request failed'); this.status=status }
}
export function requireValue(condition, status=400) {
  if (!condition) throw new HttpError(status)
}

export const digest = text => createHash('sha256').update(text).digest('hex')
export const sign = text => createHmac('sha256',process.env.MEMORIES_PEPPER).update(text).digest('hex')
export const normalize = value => value.trim().toLowerCase().replace(/\s+/g,'')
export const keyOf = (user, password) => JSON.stringify([normalize(user),normalize(password)])

export async function verifier(input, salt=randomBytes(16).toString('hex')) {
  const key = await promisify(scrypt)(sign(input),salt,64,{N:32768,r:8,p:3,maxmem:67108864})
  return salt + ':' + key.toString('hex')
}
export async function verify(input, expected) {
  const actual = await verifier(input, expected.split(':')[0])
  return actual.length === expected.length && timingSafeEqual(Buffer.from(actual),Buffer.from(expected))
}
export async function limit(scope,maximum,seconds) {
  const ok = await checked(db().rpc('album_attempt',{bucket:scope,maximum,seconds}))
  requireValue(ok,429)
}
export const clientId = req => sign(String(req.headers['x-vercel-forwarded-for'] || req.socket?.remoteAddress || 'local'))

const cookieName = process.env.VERCEL ? '__Host-memories' : 'memories'
export function cookie(res,value,age) {
  res.setHeader('Set-Cookie',cookieName+'='+value+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+age+(process.env.VERCEL?'; Secure':''))
}
export function sessionId(req) {
  const token = req.headers.cookie?.split(/; */).find(s=>s.startsWith(cookieName+'='))?.slice(cookieName.length+1)
  return token && /^[0-9a-f]{64}$/.test(token) ? digest(token) : null
}
export async function openSession(req,res) {
  const token = randomBytes(32).toString('hex')
  const old = sessionId(req)
  if (old) await checked(db().from('album_sessions').delete().eq('digest',old))
  await checked(db().from('album_sessions').insert({digest:digest(token)}))
  cookie(res,token,43200)
}
export async function closeSession(req,res) {
  cookie(res,'',0)
  const id=sessionId(req)
  if(id) await checked(db().from('album_sessions').delete().eq('digest',id))
}
export async function session(req, restricted=false) {
  const id=sessionId(req)
  requireValue(id,401)
  const row=await checked(db().from('album_sessions').select('expires_at,unlocked_until')
    .eq('digest',id).gt('expires_at',new Date().toISOString()).maybeSingle())
  requireValue(row,401)
  if (restricted) requireValue(Date.parse(row.unlocked_until)>Date.now(),403)
  return {id,expires:Date.parse(row.expires_at),unlocked:Date.parse(row.unlocked_until)||0}
}
export function protectMutation(req) {
  requireValue(req.method === 'POST',405)
  const origin = req.headers.origin
  const scheme = process.env.VERCEL ? 'https://' : 'http://'
  requireValue(origin===scheme+req.headers.host && (!req.headers['sec-fetch-site'] || req.headers['sec-fetch-site']==='same-origin'),403)
  requireValue(req.headers['content-type']?.split(';')[0] === 'application/json',415)
  requireValue(Number(req.headers['content-length']||0)<=4096,413)
}
export async function bodyOf(req) {
  protectMutation(req)
  let body
  try {
    body = req.body
    if(body===undefined) {
      let raw=''
      for await (const chunk of req) {
        raw+=chunk
        requireValue(raw.length<=4096,413)
      }
      body=JSON.parse(raw)
    }
  } catch (error) { throw error instanceof HttpError ? error : new HttpError(400) }
  requireValue(body && typeof body==='object' && !Array.isArray(body) && JSON.stringify(body).length<=4096)
  return body
}
export function json(res,body,status=200) {
  res.setHeader('Content-Type','application/json; charset=utf-8')
  res.statusCode=status
  res.end(JSON.stringify(body))
}
export function route(handler) {
  return async (req,res) => {
    res.setHeader('Cache-Control','private, no-store')
    res.setHeader('X-Content-Type-Options','nosniff')
    try { await handler(req,res) }
    catch(error) {
      // Scrolling or navigating away can cancel a thumbnail or video range.
      if (req.aborted || res.destroyed) return
      if (res.headersSent) {res.destroy(); return}
      if (!(error instanceof HttpError)) console.error('Album request failed',error.name)
      json(res,{ok:false},error instanceof HttpError ? error.status : 503)
    }
  }
}
