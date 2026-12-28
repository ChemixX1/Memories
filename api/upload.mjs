import { randomUUID } from 'node:crypto'
import { checked, categories, bucketFor, tableFor, db } from '../server/db.mjs'
import { requireValue, limit, session, route, json, sign, bodyOf, HttpError } from '../server/access.mjs'
import { optimize, maxBytes } from '../server/optimize.mjs'

const types=['image/jpeg','image/png','image/webp','video/mp4','video/quicktime']

// The temporary object is never readable from the browser. Its path is bound
// to this session and category, so it cannot be imported into another album.
export default route(async(req,res)=>{
  const {action,category,type,size,title,note,id}=await bodyOf(req)
  requireValue(categories.includes(category) && types.includes(type))
  const restricted=category==='Prohibidos'
  const user=await session(req,restricted)
  const temp=db().storage.from('album-pendientes')
  const pathOf=uuid=>sign(JSON.stringify([user.id,category,type,uuid]))
  if(action==='start') {
    requireValue(Number.isInteger(size) && size>0 && size<=maxBytes,413)
    await limit('start:'+user.id,20,600)
    const stale=await checked(temp.list('',{limit:100,sortBy:{column:'created_at',order:'asc'}}))
    const expired=stale.filter(f=>Date.parse(f.created_at)<Date.now()-3*3600000)
    if (expired.length) await checked(temp.remove(expired.map(f=>f.name)))
    const ticket=randomUUID()
    const { signedUrl }=await checked(temp.createSignedUploadUrl(pathOf(ticket)))
    return json(res,{id:ticket,signedUrl})
  }
  requireValue(action==='finish' && typeof id==='string' && /^[a-f0-9-]{36}$/.test(id))
  requireValue(typeof title==='string' && title.trim() && title.length<=80 && typeof note==='string' && note.length<=200)
  await limit('finish:'+user.id,20,600)
  const path=pathOf(id)
  const data=await checked(temp.download(path))
  const asset=randomUUID()
  const dest=db().storage.from(bucketFor(category))
  const written=[]
  try {
    let result
    try {
      result=await optimize(Buffer.from(await data.arrayBuffer()),type.startsWith('video/'))
    } catch (error) {
      if(error.code==='ENOENT' || error.code==='EACCES') throw error
      throw new HttpError(422)
    }
    await session(req,restricted)
    const {media,preview,...info}=result
    const video=info.kind==='video'
    for(const [file,bytes,contentType] of [
      [asset+'.thumb.webp',preview,'image/webp'],
      [asset+(video?'.mp4':'.webp'),media,video?'video/mp4':'image/webp']
    ]) {
      await checked(dest.upload(file,bytes,{contentType,cacheControl:'0'}))
      written.push(file)
    }
    await checked(db().from(tableFor(category)).insert({...info,asset,category,title:title.trim(),note:note.trim()}))

  } catch(error) {
    if(written.length) await dest.remove(written)
    throw error
  } finally {
    await temp.remove([path])
  }
  json(res,{ok:true})
})
