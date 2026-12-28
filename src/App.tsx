import { useCallback, useEffect, useState } from 'react';
import { Lock, Plus } from 'lucide-react';
import LoginScreen from './components/LoginScreen';
import Navbar from './components/Navbar';
import HeroCarousel from './components/HeroCarousel';
import PolaroidScrapbookGrid from './components/PolaroidScrapbookGrid';
import AmbientBackground from './components/AmbientBackground';
import MasonryDriftWall from './components/MasonryDriftWall';
import PhotoLightbox from './components/PhotoLightbox';
import ProhibidosPinModal from './components/ProhibidosPinModal';
import AddPhotoModal from './components/AddPhotoModal'
import { ApiError, loadAlbum, request } from './api'
import type { CollagePhotoItem, PhotoCategory } from './data/photos'

export default function App() {
  const [guest, setGuest] = useState(false)
  const [selectedCategory, setSelectedCategory] = useState<PhotoCategory>('Aventuras')
  const [categoryPhotos, setPhotos] = useState<CollagePhotoItem[]>([])
  const [isPinModalOpen, setIsPinModalOpen] = useState(false)
  const [activePhoto, setActivePhoto] = useState<CollagePhotoItem | null>(null)
  const [adding, setAdding] = useState(false)
  const [loading, setLoading] = useState(true)
  const [reload, setReload] = useState(0)
  const [error, setError] = useState('')
  const [expires, setExpires] = useState(0)
  const [until, setUntil] = useState(0)
  const isProhibidosUnlocked = selectedCategory === 'Prohibidos' && !!until

  const clear = useCallback(() => {
    setPhotos([])
    setActivePhoto(null)
    setIsPinModalOpen(false)
    setAdding(false)
    setError('')
  }, [])

  const leave = useCallback(() => {
    clear()
    setGuest(true)
    setSelectedCategory('Aventuras')
    setUntil(0)
    setExpires(0)
  }, [clear])

  const handleLogout = useCallback(async () => {
    leave()
    try {
      await request('logout')
      new BroadcastChannel('memories').postMessage('logout')
    } catch {
      setError('No se confirmó el cierre de sesión. Comprueba la conexión y vuelve a intentarlo.')
    }
  }, [leave])

  const handleSelectCategory = useCallback((cat:PhotoCategory) => {
    if (cat === selectedCategory) return
    if (cat === 'Prohibidos') { setIsPinModalOpen(true); return }
    clear()
    if (selectedCategory === 'Prohibidos') {
      setUntil(0)
      void request('lock').then(() => new BroadcastChannel('memories').postMessage('lock')).catch(handleLogout)
    }
    setSelectedCategory(cat)
  }, [selectedCategory,clear,handleLogout])

  const handleProhibidosUnlocked = useCallback(async (pin:string) => {
    try {
      const result = await request<{until:string}>('unlock',{pin})
      clear()
      setUntil(Date.parse(result.until))
      setSelectedCategory('Prohibidos')
    } catch(err) {
      if (err instanceof ApiError && err.status === 401) leave()
      throw err
    }
  },[clear,leave])

  useEffect(() => {
    if (guest) return
    const channel = new BroadcastChannel('memories')
    channel.onmessage = event => {
      if (event.data === 'logout') leave()
      if (event.data === 'lock' && selectedCategory === 'Prohibidos') {
        clear()
        setUntil(0)
        setSelectedCategory('Aventuras')
      }
    }
    return () => channel.close()
  },[guest,leave,clear,selectedCategory])

  useEffect(() => {
    if (guest) return
    let stale = false
    setLoading(true)
    loadAlbum(selectedCategory).then(data => {
      if (stale) return
      setLoading(false)
      setPhotos(data.items)
      setExpires(data.expires)
      if (selectedCategory === 'Prohibidos') setUntil(data.unlocked)
    }).catch(err => {
      if (stale) return
      if (err instanceof ApiError && err.status === 401) leave()
      else if (err instanceof ApiError && err.status === 403) handleSelectCategory('Aventuras')
      else setError('No pudimos cargar los recuerdos.')
    })
    return () => { stale = true }
  },[guest,selectedCategory,reload,leave,handleSelectCategory])

  useEffect(() => {
    if (!expires) return
    const check = () => {
      if (Date.now() >= expires) leave()
      else if (until && Date.now() >= until) handleSelectCategory('Aventuras')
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

  if (guest) return <>
    <LoginScreen onAuthenticated={() => {setError(''); setGuest(false)}} />
    {error && <button className="fixed inset-x-0 bottom-0 bg-red-950 p-4" onClick={handleLogout}>{error} Reintentar</button>}
  </>

  if (error) return <div role="alert" className="grid min-h-dvh place-content-center gap-4 text-center">
    {error}
    <button onClick={() => {setError(''); setReload(v => v+1)}}>Reintentar</button>
    <button onClick={handleLogout}>Cerrar sesión</button>
  </div>
  if (!expires) return <div className="grid min-h-dvh place-content-center" role="status">Abriendo el álbum…</div>

  return (
    <div className="relative min-h-dvh w-full bg-black text-white">
      {/* Sticky Top Navbar: No white line, much larger Logo on left (desktop) / right (mobile) */}
      <div className="sticky top-0 z-40">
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
            onClick={() => handleSelectCategory('Aventuras')}
            className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white/12 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-white uppercase transition hover:bg-white hover:text-black"
          >
            <Lock className="h-3 w-3" />
            Bloquear ahora
          </button>
        </div>
      ) : null}

      <div className="flex justify-center py-2">
        <button type="button" onClick={() => setAdding(true)}
          className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-zinc-950 px-5 py-2 font-montserrat text-xs font-semibold text-white transition hover:bg-white hover:text-black">
          <Plus className="h-4 w-4" /> Añadir recuerdo
        </button>
      </div>
      {adding && <AddPhotoModal category={selectedCategory} onClose={() => setAdding(false)}
        onAdded={() => { setAdding(false); setReload(v => v+1) }} />}
      {categoryPhotos.length > 0 ? <main className="w-full bg-black">
        {/* 1. HERO SECTION: 5-Card 3D Fan with real photos & videos */}
        <HeroCarousel
          items={categoryPhotos}
          category={selectedCategory}
          onSelectPhoto={photo => setActivePhoto(photo)}
        />

        {/* 2. "Juntos siempre" 3x3 POLAROID SCRAPBOOK SECTION */}
        <PolaroidScrapbookGrid
          items={categoryPhotos}
          onSelectPhoto={photo => setActivePhoto(photo)}
        />

        {/* 3. CONTINUOUS UPWARD 3D DRIFT WALL — Positioned further down below the "Juntos siempre" section, every column 100% populated */}
        <section
          aria-label="Muro de recuerdos en movimiento continuo"
          className="relative mt-16 flex h-[94vh] min-h-[700px] w-full flex-col overflow-hidden bg-black sm:mt-24"
        >
          <AmbientBackground />

          <div className="relative z-10 min-h-0 flex-1 w-full overflow-hidden">
            <MasonryDriftWall
              items={categoryPhotos}
              frameStyle="blanco"
              isPaused={false}
              is3DView={true}
              speed={36}
              onSelectPhoto={photo => setActivePhoto(photo)}
            />

            {/* Pure Black Top, Bottom & Side Seamless Blend Gradients */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 z-20 h-20 bg-gradient-to-b from-black via-black/65 to-transparent"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-24 bg-gradient-to-t from-black via-black/75 to-transparent"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 z-20 w-10 bg-gradient-to-r from-black via-black/45 to-transparent sm:w-20"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 z-20 w-10 bg-gradient-to-l from-black via-black/45 to-transparent sm:w-20"
            />
          </div>
        </section>
      </main> : <p className="mt-16 text-center text-sm text-white/70">{loading ? 'Preparando el álbum…' : 'Aún no hay recuerdos en esta sección.'}</p>}

      {/* Modals */}
      <ProhibidosPinModal
        isOpen={isPinModalOpen}
        onClose={() => setIsPinModalOpen(false)}
        onUnlock={handleProhibidosUnlocked}
      />

      <PhotoLightbox
        photo={activePhoto}
        photos={categoryPhotos}
        onClose={() => setActivePhoto(null)}
        onSelect={photo => setActivePhoto(photo)}
      />
    </div>
  );
}
