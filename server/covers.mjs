import { readFile } from 'node:fs/promises'
import sharp from 'sharp'

// Only these three already-public login assets may be included in the site.
// The rest of Storage always requires a session and is never scanned at build time.
const covers = { fondo: 1152, mobile: 640, logo: 0 }

async function original(name) {
  if (process.env.VERCEL_ENV === 'production') {
    const path = '/storage/v1/object/authenticated/album-portada/' + name + '.webp'
    const result = await fetch(process.env.SUPABASE_URL + path, {
      headers: { apikey: process.env.SUPABASE_SECRET_KEY },
      redirect: 'error', signal: AbortSignal.timeout(15000)
    })
    if (!result.ok) throw new Error('No se pudo preparar la portada ' + name)
    return Buffer.from(await result.arrayBuffer())
  }
  // Local builds and tests don't need credentials or an internet connection.
  try {
    return await readFile('src/assets/' + name + '.webp')
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
    return null
  }
}

export function coverAssets() {
  return {
    name: 'public-login-images',
    apply: 'build',
    enforce: 'post',
    async generateBundle(_options, bundle) {
      const page = bundle['index.html']
      if (!page || page.type !== 'asset') throw new Error('Falta la página de acceso')
      await Promise.all(Object.entries(covers).map(async ([name, width]) => {
        const bytes = await original(name)
        if (!bytes) return
        const emit = (file, source) => {
          if (name === 'logo') {
            this.emitFile({type:'asset', fileName:'portada/logo.webp', source})
            return
          }
          // Use the same content-addressed URL in preload and picture so a
          // new deploy cannot serve a stale background or download it twice.
          const ref = this.emitFile({type:'asset', name:file + '.webp', source})
          const path = '/' + this.getFileName(ref)
          page.source = String(page.source).replaceAll('/portada/' + file + '.webp', path)
        }
        emit(name, bytes)
        if (width) {
          const smaller = await sharp(bytes).resize({width, withoutEnlargement:true})
            .webp({quality:86, effort:6}).toBuffer()
          emit(name + '-' + width, smaller.length < bytes.length ? smaller : bytes)
        }
      }))
    }
  }
}
