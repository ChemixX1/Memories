import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { Lock, Plus } from 'lucide-react'
import LoginScreen from './components/LoginScreen'
import { ApiError, loadAlbum, request } from './api'
import type { AlbumSection, CollagePhotoItem, PhotoCategory } from './data/photos'

const Navbar = lazy(() => import('./components/Navbar'))
const Gallery = lazy(() => import('./components/Gallery'))
const PhotoLightbox = lazy(() => import('./components/PhotoLightbox'))
const ProhibidosPinModal = lazy(() => import('./components/ProhibidosPinModal'))
const AddPhotoModal = lazy(() => import('./components/AddPhotoModal'))

const SESSION_HINT_KEY = 'memories:session'

function readSessionHint() {
  try { return sessionStorage.getItem(SESSION_HINT_KEY) === '1' } catch { return false }
}

function writeSessionHint(active: boolean) {
  try {
    if (active) sessionStorage.setItem(SESSION_HINT_KEY, '1')
    else sessionStorage.removeItem(SESSION_HINT_KEY)
  } catch { /* ignore storage restrictions */ }
}

function notify(event: 'lock' | 'logout' | 'changed') {
  if (!('BroadcastChannel' in window)) return
  const channel = new BroadcastChannel('memories')
  channel.postMessage(event)
  channel.close()
}

export default function App() {
  const [guest, setGuest] = useState(false)
  const [sessionHint, setSessionHint] = useState(readSessionHint)
  const [selectedCategory, setSelectedCategory] = useState<AlbumSection>('Inicio')
  const [categoryPhotos, setPhotos] = useState<CollagePhotoItem[]>([])
  const [isPinModalOpen, setIsPinModalOpen] = useState(false)
  const [activePhoto, setActivePhoto] = useState<CollagePhotoItem | null>(null)
  const [adding, setAdding] = useState(false)
  const [hidden, setHidden] = useState(document.hidden)
  const [loading, setLoading] = useState(true)
  const [reload, setReload] = useState(0)
  const [error, setError] = useState('')
  const [expires, setExpires] = useState(0)
  const [until, setUntil] = useState(0)
  const isProhibidosUnlocked = selectedCategory === 'Prohibidos' && !!until

  const clear = useCallback(() => {
    setLoading(true)
    setPhotos([])
    setActivePhoto(null)
    setIsPinModalOpen(false)
    setAdding(false)
    setError('')
  }, [])

  const leave = useCallback(() => {
    clear()
    writeSessionHint(false)
    setSessionHint(false)
    setGuest(true)
    setSelectedCategory('Inicio')
    setUntil(0)
    setExpires(0)
  }, [clear])

  const handleLogout = useCallback(async () => {
    leave()
    try {
      await request('logout')
      notify('logout')
    } catch {
      setError('No se confirmó el cierre de sesión. Comprueba la conexión y vuelve a intentarlo.')
    }
  }, [leave])

  const handleSelectCategory = useCallback((cat:AlbumSection) => {
    if (cat === selectedCategory) return
    window.scrollTo({top:0, behavior:'instant'})
    if (cat === 'Prohibidos') { setIsPinModalOpen(true); return }
    clear()
    if (selectedCategory === 'Prohibidos') {
      setUntil(0)
      void request('lock').then(() => notify('lock')).catch(handleLogout)
    }
    setSelectedCategory(cat)
  }, [selectedCategory,clear,handleLogout])

  const handleProhibidosUnlocked = useCallback(async (pin:string) => {
    try {
      const result = await request<{until:string}>('unlock',{pin})
      // Keep an in-progress upload mounted while its private tag is unlocked.
      setIsPinModalOpen(false)
      setActivePhoto(null)
      setPhotos([])
      setLoading(true)
      setError('')
      window.scrollTo({top:0, behavior:'instant'})
      setUntil(Date.parse(result.until))
      setSelectedCategory('Prohibidos')
    } catch(err) {
      if (err instanceof ApiError && err.status === 401) leave()
      throw err
    }
  },[leave])

  useEffect(() => {
    if (guest || !('BroadcastChannel' in window)) return
    const channel = new BroadcastChannel('memories')
    channel.onmessage = event => {
      if (event.data === 'logout') leave()
      if (event.data === 'changed') setReload(v => v + 1)
      if (event.data === 'lock' && selectedCategory === 'Prohibidos') {
        clear()
        setUntil(0)
        setSelectedCategory('Inicio')
      }
    }
    return () => channel.close()
  },[guest,leave,clear,selectedCategory])

  useEffect(() => {
    if (!sessionHint || guest) return
    void import('./components/Navbar')
    void import('./components/Gallery')
    void import('./components/HeroCarousel')
  }, [sessionHint, guest])

  // While on the login screen, progressively warm Inicio chunks starting from Hero.
  useEffect(() => {
    if (!guest && expires) return
    let cancelled = false
    const timer = window.setTimeout(() => {
      void (async () => {
        if (cancelled) return
        await Promise.all([
          import('./components/Navbar'),
          import('./components/Gallery'),
          import('./components/HeroCarousel'),
        ])
        if (cancelled) return
        await import('./components/PolaroidScrapbookGrid')
        if (cancelled) return
        await Promise.all([
          import('./components/MasonryDriftWall'),
          import('./components/AmbientBackground'),
        ])
        if (cancelled) return
        await Promise.all([
          import('./components/PhotoLightbox'),
          import('./components/AddPhotoModal'),
          import('./components/ProhibidosPinModal'),
        ])
      })()
    }, 150)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [guest, expires])

  useEffect(() => {
    if (guest) return
    let stale = false
    setLoading(true)
    // Defer one microtask so React's development remount cannot start two requests.
    void Promise.resolve().then(async () => {
      if (stale) return
      return loadAlbum(selectedCategory)
    }).then(data => {
      if (stale || !data) return
      writeSessionHint(true)
      setSessionHint(true)
      setLoading(false)
      setPhotos(data.items)
      setExpires(data.expires)
      if (selectedCategory === 'Prohibidos') setUntil(data.unlocked)
    }).catch(err => {
      if (stale) return
      if (err instanceof ApiError && err.status === 401) leave()
      else if (err instanceof ApiError && err.status === 403) handleSelectCategory('Inicio')
      else setError('No pudimos cargar los recuerdos.')
    })
    return () => { stale = true }
  },[guest,selectedCategory,reload,leave,handleSelectCategory])

  useEffect(() => {
    if (!expires) return
    const check = () => {
      if (Date.now() >= expires) leave()
      else if (until && Date.now() >= until) handleSelectCategory('Inicio')
    }
    const timer = setTimeout(check,Math.max(0,Math.min(expires,until || expires) - Date.now()+20))
    document.addEventListener('visibilitychange',check)
    window.addEventListener('pageshow',check)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange',check)
      window.removeEventListener('pageshow',check)
    }
  },[expires,until,leave,handleSelectCategory])

  useEffect(() => {
    const handleVisibility = () => setHidden(document.hidden)
    document.addEventListener('visibilitychange', handleVisibility)
    return () => document.removeEventListener('visibilitychange', handleVisibility)
  }, [])

  function added(category: PhotoCategory) {
    setAdding(false)
    notify('changed')
    if (selectedCategory === category || (selectedCategory === 'Inicio' && category !== 'Prohibidos')) {
      setReload(v => v + 1)
    } else {
      handleSelectCategory(category)
    }
  }

  // A valid session cookie can outlive the hint in this tab.
  if (!guest && !expires && !error) {
    return <div className="min-h-dvh w-full bg-black" aria-hidden="true" />
  }

  if (guest) return <>
    <LoginScreen onAuthenticated={() => {
      writeSessionHint(true)
      setSessionHint(true)
      setError('')
      setGuest(false)
      void import('./components/Navbar')
      void import('./components/Gallery')
      void import('./components/HeroCarousel')
      setReload(v => v+1)
    }} />
    {error && <button className="fixed inset-x-0 bottom-0 bg-red-950 p-4" onClick={handleLogout}>{error} Reintentar</button>}
  </>

  if (error) return <div role="alert" className="grid min-h-dvh place-content-center gap-4 text-center">
    {error}
    <button onClick={() => {setError(''); setReload(v => v+1)}}>Reintentar</button>
    <button onClick={handleLogout}>Cerrar sesión</button>
  </div>

  return (
    <div className="animate-page-reveal relative min-h-dvh w-full bg-black text-white">
      <Suspense fallback={<div className="min-h-dvh w-full bg-black" aria-hidden="true" />}>
        <div className="sticky top-0 z-40 min-h-24">
          <Navbar
            selectedCategory={selectedCategory}
            isProhibidosUnlocked={isProhibidosUnlocked}
            onSelectCategory={handleSelectCategory}
            onLogout={handleLogout}
          />
        </div>

        {/* Quick re-lock bar when inside Prohibidos */}
        {selectedCategory === 'Prohibidos' && isProhibidosUnlocked ? (
          <div className="flex items-center justify-center gap-3 bg-zinc-950 px-4 py-2 font-montserrat text-[11px] text-zinc-300">
            <span className="tracking-wider uppercase">Zona Prohibida Desbloqueada</span>
            <button
              type="button"
              onClick={() => handleSelectCategory('Inicio')}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white/12 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-white uppercase transition hover:bg-white hover:text-black"
            >
              <Lock className="h-3 w-3" />
              Bloquear ahora
            </button>
          </div>
        ) : null}

        <div className={`flex justify-center pb-2 ${selectedCategory === 'Inicio' ? 'pt-7 lg:pt-2' : 'pt-2'}`}>
          <button type="button" onClick={() => setAdding(true)}
            className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-zinc-950 px-5 py-2 font-montserrat text-xs font-semibold text-white transition hover:bg-white hover:text-black">
            <Plus className="h-4 w-4" /> Añadir recuerdo
          </button>
        </div>

        {categoryPhotos.length > 0 && <Gallery key={selectedCategory} items={categoryPhotos}
          section={selectedCategory} onSelectPhoto={setActivePhoto}
          paused={hidden || adding || isPinModalOpen || !!activePhoto} />}
        {!loading && !categoryPhotos.length &&
          <p className="mt-16 text-center text-sm text-white/70">Aún no hay recuerdos en esta sección.</p>}
      </Suspense>

      <Suspense fallback={null}>
        {adding && <AddPhotoModal initial={selectedCategory === 'Inicio' ? 'Aventuras' : selectedCategory}
          unlocked={isProhibidosUnlocked} pinOpen={isPinModalOpen}
          onRequestPin={() => setIsPinModalOpen(true)}
          onClose={() => setAdding(false)} onAdded={added} />}
      </Suspense>
      <Suspense fallback={null}>
        {isPinModalOpen && <ProhibidosPinModal isOpen
          onClose={() => setIsPinModalOpen(false)} onUnlock={handleProhibidosUnlocked} />}
        {activePhoto && <PhotoLightbox photo={activePhoto} photos={categoryPhotos}
          onClose={() => setActivePhoto(null)} onSelect={setActivePhoto} />}
      </Suspense>
    </div>
  )
}
