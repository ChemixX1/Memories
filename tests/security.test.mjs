import test from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import sharp from 'sharp'
import { verifier,verify,sessionId,protectMutation,keyOf,bodyOf } from '../server/access.mjs'
import { optimize } from '../server/optimize.mjs'
import { bucketFor,tableFor } from '../server/db.mjs'

process.env.MEMORIES_PEPPER=randomBytes(32).toString('hex')
test('Verificadores independientes con sal y comparación de entrada',async()=>{
  const sample=randomBytes(16).toString('hex')
  const stored=await verifier(sample)
  assert.notEqual(stored,await verifier(sample))
  assert.ok(await verify(sample,stored))
  assert.ok(!await verify(sample+' ',stored))
  assert.equal(keyOf(' A B ',' C '),keyOf('ab','c'))
  assert.notEqual(keyOf('a','bc'),keyOf('ab','c'))
})
test('Cookies vacías o mal formadas no autorizan acceso',()=>{
  for(const cookie of [undefined,'memories=true','memories=xyz']) assert.equal(sessionId({headers:{cookie}}),null)
})
test('Se rechazan peticiones mutables sin origen válido y sin JSON',async()=>{
  const headers={origin:'http://localhost',host:'localhost','content-type':'application/json'}
  const req={method:'POST',headers,body:{action:'list'}}
  assert.deepEqual(await bodyOf(req),req.body)
  for(const change of [{origin:null},{origin:'https://example.org'},{'sec-fetch-site':'same-site'},{'content-type':'text/plain'},{'content-length':'5000'}])
    assert.throws(()=>protectMutation({...req,headers:{...headers,...change}}))
  assert.throws(()=>protectMutation({...req,method:'GET'}))
  await assert.rejects(bodyOf({...req,body:[]}))
})
test('Prohibidos tiene tabla y bucket exclusivos',()=>{
  for(const name of ['Aventuras','Amorcitos','Momentos Graciosos']){
    assert.notEqual(bucketFor(name),bucketFor('Prohibidos'))
    assert.notEqual(tableFor(name),tableFor('Prohibidos'))
  }
})
test('Rechaza archivos inválidos y formatos disfrazados',async()=>{
  for(const value of ['', '<svg/>','invalid']) for(const video of [true,false]) await assert.rejects(optimize(Buffer.from(value),video))
})
test('Elimina metadatos y limita las dimensiones',async()=>{
  const original=await sharp({create:{width:2200,height:1700,channels:3,background:'#aabbcc'}}).withMetadata().jpeg().toBuffer()
  const {media,preview}=await optimize(original,false)
  const info=await sharp(media).metadata()
  assert.equal(info.format,'webp')
  assert.equal(info.width,1440)
  assert.equal(info.exif,undefined)
  assert.equal((await sharp(preview).metadata()).width,520)
})
test('Transcodifica un vídeo sintético con carátula WebP',async()=>{
  const video=execFileSync('ffmpeg',['-v','error','-f','lavfi','-i','color=c=black:s=320x180:d=1','-c:v','libx264','-movflags','frag_keyframe+empty_moov','-f','mp4','pipe:1'])
  const result=await optimize(video,true)
  assert.equal(result.kind,'video')
  assert.equal(result.media.toString('ascii',4,8),'ftyp')
  assert.equal((await sharp(result.preview).metadata()).format,'webp')
})
