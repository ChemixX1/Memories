import { useEffect, useState, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { Upload, X } from 'lucide-react'
import { TAGS, type PhotoCategory } from '../data/photos'
import { ApiError, upload } from '../api'

interface Props {
  initial: PhotoCategory
  unlocked: boolean
  pinOpen: boolean
  onRequestPin: () => void
  onClose: () => void
  onAdded: (category: PhotoCategory) => void
}

export default function AddPhotoModal({initial, unlocked, pinOpen, onRequestPin, onAdded, onClose}:Props) {
  const [category,setCategory] = useState(initial)
  const [file,setFile] = useState<File>()
  const [title,setTitle] = useState('')
  const [note,setNote] = useState('')
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState('')
  const [preview,setPreview] = useState('')

  useEffect(() => {
    if (!file) return
    const local = URL.createObjectURL(file)
    setPreview(local)
    return () => URL.revokeObjectURL(local)
  },[file])

  useEffect(() => {
    const escape = (event:KeyboardEvent) => {
      if (event.key === 'Escape' && !busy && !pinOpen) onClose()
    }
    window.addEventListener('keydown',escape)
    return () => window.removeEventListener('keydown',escape)
  },[busy,pinOpen,onClose])

  async function submit(event:FormEvent) {
    event.preventDefault()
    if (!file || !title.trim() || busy) return
    if (category === 'Prohibidos' && !unlocked) return onRequestPin()
    if (file.size > 48*1024**2) return setError('El archivo supera los 48 MB.')
    setBusy(true)
    setError('')
    try {
      await upload(file,category,title,note)
      onAdded(category)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo subir el archivo. Revisa tu conexión.')
      setBusy(false)
    }
  }

  return createPortal(
    <div inert={pinOpen} role="dialog" aria-modal="true" aria-label="Añadir recuerdo"
      className="fixed inset-0 z-[45] grid place-items-center bg-black/85 p-4 font-montserrat backdrop-blur-sm">
      <form onSubmit={submit} className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-3xl border border-white/15 bg-zinc-950 p-6 text-sm text-white">
        <div className="mb-5 flex items-start justify-between">
          <div><p className="text-xs tracking-widest text-zinc-400 uppercase">{category}</p>
          <h2 className="mt-1 font-editorial text-3xl italic">Añadir recuerdo</h2></div>
          <button type="button" onClick={onClose} disabled={busy} aria-label="Cerrar"><X /></button>
        </div>
        <fieldset disabled={busy} className="grid gap-4">
          <fieldset>
            <legend className="mb-2">Etiqueta</legend>
            <div className="flex flex-wrap gap-2">
              {TAGS.map(tag => (
                <button type="button" key={tag.id} aria-pressed={tag.id === category}
                  onClick={() => {
                    setCategory(tag.id)
                    setError('')
                    if (tag.isProhibidos && !unlocked) onRequestPin()
                  }}
                  className="cursor-pointer rounded-full border border-white/25 px-3 py-2 text-xs transition hover:border-white aria-pressed:bg-white aria-pressed:font-semibold aria-pressed:text-black">
                  {tag.isProhibidos && <span aria-hidden="true">🔒 </span>}{tag.label}
                </button>
              ))}
            </div>
          </fieldset>
          <label className="grid gap-2">Foto o vídeo
            <input type="file" required accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime"
              className="w-full rounded-xl border border-white/20 p-3 text-xs file:mr-3 file:font-bold"
              onChange={e => {setFile(e.target.files?.[0]); setError('')}} />
            <span className="text-xs text-zinc-400">JPG, PNG, WebP, MP4 o MOV · Hasta 48 MB y 2 minutos</span>
          </label>
          {preview && file && (file.type.startsWith('video/') ?
            <video autoPlay muted loop controls playsInline src={preview} className="mx-auto max-h-40" /> :
            <img src={preview} alt="Vista previa" className="mx-auto max-h-40 rounded-lg" />)}
          <label>Título
            <input required value={title} maxLength={80} onChange={e => setTitle(e.target.value)}
              className="mt-1 w-full rounded-xl border border-white/20 p-3" />
          </label>
          <label>Dedicatoria (opcional)
            <textarea value={note} maxLength={200} onChange={e => setNote(e.target.value)}
              className="mt-1 w-full rounded-xl border border-white/20 p-3" />
          </label>
          {error && <p role="alert" className="text-rose-300">{error}</p>}
          <button disabled={!file || !title.trim()} className="flex items-center justify-center gap-2 rounded-full bg-white p-3 font-semibold text-black disabled:opacity-50">
            <Upload size={16} />{busy ? 'Comprimiendo y guardando…' : 'Guardar recuerdo'}
          </button>
        </fieldset>
      </form>
    </div>,document.body)
}
