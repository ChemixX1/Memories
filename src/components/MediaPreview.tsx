import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Play } from 'lucide-react'
import type { CollagePhotoItem } from '../data/photos'

export const PlaybackPaused = createContext(false)

// Share one observer across the many tiles in the moving wall. Native lazy
// loading alone can request several screens of images before they are needed.
const waiting = new WeakMap<Element, () => void>()
let observer: IntersectionObserver | undefined

export function useNearby(immediate = false) {
  const ref = useRef<HTMLDivElement>(null)
  const [nearby, setNearby] = useState(immediate)
  useEffect(() => {
    const el = ref.current
    if (!el || nearby) return
    if (!window.IntersectionObserver) { setNearby(true); return }
    observer ??= new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) waiting.get(entry.target)?.()
      }
    }, {rootMargin: '160px 0px'})
    waiting.set(el, () => setNearby(true))
    observer.observe(el)
    return () => { observer?.unobserve(el); waiting.delete(el) }
  }, [nearby])
  return {ref, nearby}
}

interface Props {
  photo: CollagePhotoItem
  priority?: boolean
  autoplay?: boolean
  showPlayIcon?: boolean
  className?: string
}

export function MediaPreview({photo, priority=false, autoplay=true, showPlayIcon=true, className=''}: Props) {
  const {ref, nearby} = useNearby(priority)
  const imgRef = useRef<HTMLImageElement>(null)
  const paused = useContext(PlaybackPaused)
  const [visible, setVisible] = useState(false)
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null)
  const video = photo.mediaType === 'video'
  const loaded = loadedSrc === photo.img

  useLayoutEffect(() => {
    const img = imgRef.current
    if (nearby && img?.complete && img.naturalWidth > 0) {
      setLoadedSrc(photo.img)
    }
  }, [nearby, photo.img])

  useEffect(() => {
    const el = ref.current
    if (!el || !video || !autoplay || !nearby || paused) return
    const io = new IntersectionObserver(([entry]) => {
      setVisible(entry.isIntersecting && entry.intersectionRatio >= .35)
    }, {threshold: [0, .35]})
    io.observe(el)
    return () => { io.disconnect(); setVisible(false) }
  }, [ref, video, autoplay, nearby, paused])

  return (
    <div className="relative h-full w-full overflow-hidden" ref={ref} data-media-ready={loaded ? '1' : '0'}>
      {nearby && <img ref={imgRef} src={photo.img} alt={video ? 'Vídeo' : photo.title} draggable={false}
        fetchPriority={priority ? 'high' : 'auto'} decoding="async"
        onLoad={() => setLoadedSrc(photo.img)} onError={() => setLoadedSrc(photo.img)}
        className={'block h-full w-full object-cover transition-opacity duration-300 ' + (loaded ? 'opacity-100 ' : 'opacity-0 ') + className} />}
      {video && autoplay && visible && !paused && (
        <video key={photo.full} src={photo.full} muted autoPlay loop playsInline preload="none"
          aria-hidden="true" disablePictureInPicture
          className={'pointer-events-none absolute inset-0 h-full w-full object-cover ' + className} />
      )}
      {video && loaded && showPlayIcon && <span aria-hidden="true" className="pointer-events-none absolute top-2 right-2 grid h-7 w-7 place-items-center rounded-full bg-black/60 text-white">
        <Play className="h-3 w-3 fill-white" />
      </span>}
    </div>
  )
}
