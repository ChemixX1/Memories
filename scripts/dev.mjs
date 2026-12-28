import { existsSync } from 'node:fs'
import { createServer, preview } from 'vite'
import album from '../api/album.mjs'
import file from '../api/file.mjs'
import upload from '../api/upload.mjs'

export async function serve(port, production=false) {
  const handlers = new Map([['/api/album',album],['/api/file',file],['/api/upload',upload]])
  const install = server => void server.middlewares.use((req,res,next)=>{
    const cover = /^\/portada\/(fondo|mobile|logo)(?:-\d+)?\.webp$/.exec(req.url)
    if (cover && (!production || !existsSync('dist' + req.url))) {
      req.url='/api/file?zone=portada&name='+cover[1]+'.webp'
      return file(req,res)
    }
    const handler = handlers.get(req.url.split('?')[0])
    if (!handler) return next()
    return handler(req,res)
  })
  const options = {port,strictPort:true,host:'127.0.0.1'}
  const config = {
    plugins:[{name:'memories-api',configureServer:install,configurePreviewServer:install}],
    server:{...options,fs:{deny:['.env','.env.*','**/.git/**','**/.private/**','**/.vercel/**',
      '**/iamgenevideos/**','**/Galleria/**','**/*.png','**/*.webp','**/*.{crt,pem}']}},
    preview:options
  }
  if(production) return preview(config)
  const server=await createServer(config)
  return server.listen()
}
if (process.argv[1]?.endsWith('dev.mjs')) {
  const production=process.argv.includes('--preview')
  const server=await serve(production?4173:5173,production)
  server.printUrls()
}
