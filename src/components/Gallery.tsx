import { lazy, Suspense, type ReactNode } from 'react'
import { PlaybackPaused, useNearby } from './MediaPreview'
import type { AlbumSection, CollagePhotoItem } from '../data/photos'

const HeroCarousel = lazy(() => import('./HeroCarousel'))
const PolaroidScrapbookGrid = lazy(() => import('./PolaroidScrapbookGrid'))
const MasonryDriftWall = lazy(() => import('./MasonryDriftWall'))
const AmbientBackground = lazy(() => import('./AmbientBackground'))

function BelowFold({children}: {children: ReactNode}) {
  const {ref,nearby} = useNearby()
  const space = <div className="min-h-[90vh]" aria-hidden="true" />
  return <div ref={ref}>
    {nearby ? <Suspense fallback={space}>{children}</Suspense> : space}
  </div>
}

interface Props {
  section: AlbumSection
  items: CollagePhotoItem[]
  paused: boolean
  onSelectPhoto: (photo: CollagePhotoItem) => void
}

export default function Gallery({section, items, paused, onSelectPhoto}: Props) {
  const props = {items, onSelectPhoto}
  return (
    <PlaybackPaused.Provider value={paused}>
      <main className="w-full bg-black" data-paused={paused}>
        {section === 'Prohibidos' ? (
          <PolaroidScrapbookGrid {...props} privateAlbum />
        ) : (
          <>
            <HeroCarousel {...props} category={section} />
            <BelowFold><PolaroidScrapbookGrid {...props} /></BelowFold>
            <BelowFold>
              <section
                aria-label="Muro de recuerdos en movimiento continuo"
                className="relative mt-16 flex h-[94vh] min-h-[700px] w-full flex-col overflow-hidden bg-black sm:mt-24"
              >
                <AmbientBackground />

                <div className="relative z-10 min-h-0 flex-1 w-full overflow-hidden">
                  <MasonryDriftWall
                    items={items}
                    frameStyle="blanco"
                    isPaused={paused}
                    is3DView={true}
                    speed={36}
                    onSelectPhoto={onSelectPhoto}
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
            </BelowFold>
          </>
        )}
      </main>
    </PlaybackPaused.Provider>
  )
}
