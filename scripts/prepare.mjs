import { readdir, readFile, writeFile, mkdir, stat } from 'node:fs/promises'
import { randomUUID, createHash } from 'node:crypto'
import { join } from 'node:path'
import { optimize } from '../server/optimize.mjs'

const source = process.argv[2] || 'iamgenevideos'
const out = '.private/album'
await mkdir(out, {recursive:true})
const files = (await readdir(source)).filter(f => /\.(jpg|jpeg|png|webp|mp4|mov)$/i.test(f)).sort()
const seen = new Map()
let total = 0, stored = 0, covers = 0
for (const file of files) {
  const input = await readFile(join(source, file))
  const video = /\.(mov|mp4)$/i.test(file)
  const hash = createHash('sha256').update(input).digest('hex')
  total += input.length
  if (!seen.has(hash)) {
    const id = randomUUID()
    const base = join(out, hash)
    const ext = video ? '.mp4' : '.webp'
    let info
    try {
      info = JSON.parse(await readFile(base+'.json', 'utf8'))
    } catch {
      const {media, preview, ...metadata} = await optimize(input, video, true)
      await writeFile(join(out,id+ext),media)
      await writeFile(join(out,id+'.thumb.webp'),preview)
      info = {asset:id, ...metadata}
      await writeFile(base+'.json',JSON.stringify(info))
    }
    stored += (await stat(join(out,info.asset+ext))).size
    covers += (await stat(join(out,info.asset+'.thumb.webp'))).size
    seen.set(hash,info)
  }
}
console.log({entries:files.length, unique:seen.size, total, stored, covers, reduction:1-(stored+covers)/total})
