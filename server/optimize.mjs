import sharp from 'sharp'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'


const run = promisify(execFile)
export const maxBytes = 48 * 1024 ** 2

export async function optimize(input, video, local = false) {
  if (!input.length || input.length > maxBytes) throw new Error('size')
  let media, source = input
  if (video) {
    if (input.toString('ascii', 4, 8) !== 'ftyp') throw new Error('format')
    const binary = process.env.VERCEL ? join(process.cwd(), 'node_modules/@seankit/ffmpeg-linux-x64/bin/ffmpeg') : 'ffmpeg'
    const dir = await mkdtemp(join(tmpdir(), 'recuerdo-'))
    try {
      await writeFile(join(dir, 'input.mp4'), input)
      const ffmpeg = (...args) => run(binary, ['-nostdin', '-v', 'error', ...(local ? [] : ['-xerror']),
        '-protocol_whitelist', 'file', '-threads', '2', '-f', 'mov', '-i', 'input.mp4',
        '-map_metadata', '-1', '-map_chapters', '-1', ...args],
      { cwd: dir, windowsHide: true, timeout: 100000, env: { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot } })
      const { stdout } = await ffmpeg('-map', '0:V:0', '-map', '0:a:0?', '-t', '121',
        '-vf', 'scale=w=min(if(gt(iw\\,ih)\\,1280\\,720)\\,iw):h=min(if(gt(iw\\,ih)\\,720\\,1280)\\,ih):force_original_aspect_ratio=decrease:force_divisible_by=2,setsar=1',
        '-c:v', 'libx264', '-threads', '2', '-crf', '27', '-preset', local ? 'medium' : 'fast',
        '-maxrate', '1400k', '-bufsize', '2800k', '-fpsmax', '30', '-pix_fmt', 'yuv420p',
        '-c:a', 'aac', '-ac', '2', '-b:a', '80k', '-movflags', '+faststart', '-progress', 'pipe:1', 'media.mp4')
      if (Number([...stdout.matchAll(/out_time_us=(\d+)/g)].at(-1)?.[1]) > 120100000) throw new Error('duration')
      await ffmpeg('-map', '0:V:0', '-frames:v', '1', '-an', '-vf', 'scale=640:-2', 'cover.png')
      source = await readFile(join(dir, 'cover.png'))
      media = await readFile(join(dir, 'media.mp4'))
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  }
  const image = sharp(source, { limitInputPixels: 60000000 }).rotate()
  const { format, pages } = await image.metadata()
  if (!['jpeg','png','webp'].includes(format) || pages > 1) throw new Error('format')
  const resized = (n, quality) => image.clone().resize(n, n, {fit:'inside', withoutEnlargement:true})
    .webp({quality, effort:5}).toBuffer({resolveWithObject:true})
  const { data: preview, info } = await resized(520, 64)
  if (!video) media = (await resized(1440, 73)).data
  return { media, preview, width:info.width, height:info.height, kind:video ? 'video' : 'photo' }
}
