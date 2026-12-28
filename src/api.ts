import {
  fillLoveDescription,
  formatCapturedDate,
  loveWordForIndex,
  type CollagePhotoItem,
  type PhotoCategory
} from './data/photos'

export class ApiError extends Error {
  status: number
  constructor(status: number) {
    super(status === 429 ? 'Demasiados intentos. Vuelve a intentarlo en 10 minutos.'
      : status === 422 ? 'No se pudo procesar el archivo. Revisa su formato y duración.'
      : status === 413 ? 'El archivo supera los 48 MB.'
      : 'No pudimos completar la solicitud. Vuelve a intentarlo.')
    this.status = status
  }
}

export async function request<T = { ok: boolean }>(action: string, values: object = {}, path = 'album'): Promise<T> {
  const res = await fetch('/api/' + path, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, ...values }), cache: 'no-store'
  })
  if (!res.ok) throw new ApiError(res.status)
  return res.json()
}

interface Row {
  id: string
  asset: string
  kind: 'photo' | 'video'
  width: number
  height: number
  title: string
  note: string
  subtitle: string
  tag: string
  mat: CollagePhotoItem['matDisposition']
  captured?: string
}

export async function loadAlbum(category: PhotoCategory) {
  const {rows, expires, unlocked} = await request<{rows:Row[],expires:number,unlocked:number}>('list', {category})
  const zone = category === 'Prohibidos' ? 'prohibidos' : 'recuerdos'
  const items = rows.map((row, index): CollagePhotoItem => {
    const path = '/api/file?zone=' + zone + '&name=' + row.asset
    const description = fillLoveDescription(row.subtitle || '', row.note || '', index)
    return {
      id: row.id, img: path + '.thumb.webp', full: path + (row.kind === 'video' ? '.mp4' : '.webp'),
      mediaType: row.kind === 'video' ? 'video' : 'image', width: row.width, height: row.height,
      title: loveWordForIndex(index), subtitle: row.tag ? description : row.title, sourceTitle: row.title,
      polaroidNote: row.note || (row.tag ? description : row.title), tag: row.tag || '#' + category.replace(/\s+/g, ''),
      capturedDate: formatCapturedDate(row.captured), matDisposition: row.mat, category
    }
  })
  return { items, expires, unlocked }
}

export async function upload(file: File, category: PhotoCategory, title: string, note: string) {
  const type = file.type
  const {id,signedUrl} = await request<{id:string,signedUrl:string}>('start',{category,type,size:file.size},'upload')
  const sent = await fetch(signedUrl, { method:'PUT', body:file, headers:{'Content-Type':type}, credentials:'omit' })
  if (!sent.ok) throw new ApiError(sent.status)
  await request('finish',{id,type,title,note,category},'upload')
}
