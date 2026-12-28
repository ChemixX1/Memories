import { Heart, Play } from 'lucide-react';
import type { CollagePhotoItem } from '../data/photos';

interface PolaroidScrapbookGridProps {
  items: CollagePhotoItem[];
  onSelectPhoto: (photo: CollagePhotoItem) => void;
}

const CARD_ROTATIONS = [
  '-rotate-[1.8deg]',
  'rotate-[1.4deg]',
  '-rotate-[1.2deg]',
  'rotate-[1.5deg]',
  '-rotate-[0.8deg]',
  '-rotate-[1.6deg]',
  'rotate-[1.3deg]',
  '-rotate-[1.4deg]',
  'rotate-[1.6deg]'
];

const TAPE_ROTATIONS = [
  '-rotate-[4deg]',
  'rotate-[3deg]',
  '-rotate-[2deg]',
  'rotate-[5deg]',
  '-rotate-[3deg]',
  'rotate-[4deg]',
  '-rotate-[5deg]',
  'rotate-[2deg]',
  '-rotate-[3deg]'
];

const SCRAPBOOK_NOTES: Record<number, { text: string; positionClass: string }> = {
  0: {
    text: 'Tú, Yo,\nSiempre ♡',
    positionClass: '-top-3.5 -left-2.5 -rotate-6'
  },
  2: {
    text: 'Almas\ngemelas ♡',
    positionClass: '-top-3.5 -right-2.5 rotate-6'
  },
  5: {
    text: 'Más amor\ncada día ♡',
    positionClass: 'top-1/2 -right-3.5 -translate-y-1/2 rotate-3'
  },
  6: {
    text: 'Colecciona\nmomentos ♡',
    positionClass: '-bottom-3.5 -left-2.5 -rotate-4'
  }
};

function DoubleSketchHearts({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 34"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none ${className}`}
    >
      <path
        d="M14 27C14 27 4 19.5 4 12C4 8.2 7 5.5 10.2 5.5C12.3 5.5 13.7 6.8 14.5 8.4C15.4 6.8 17 5.5 19.1 5.5C22.4 5.5 25 8.2 25 12C25 19.4 14 27 14 27Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M33 29C33 29 25 22.8 25 16.5C25 13.4 27.4 11.2 30 11.2C31.7 11.2 32.8 12.2 33.5 13.5C34.2 12.2 35.5 11.2 37.2 11.2C39.9 11.2 42 13.4 42 16.5C42 22.7 33 29 33 29Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SatinRibbonBow() {
  return (
    <svg
      viewBox="0 0 90 74"
      fill="none"
      aria-hidden="true"
      className="pointer-events-none h-15 w-19 drop-shadow-[0_6px_12px_rgba(0,0,0,0.65)] sm:h-18 sm:w-22"
    >
      <path d="M42 34L20 70L31 68L46 39Z" fill="#5c1624" />
      <path d="M48 34L72 69L60 68L44 39Z" fill="#4a101c" />
      <path
        d="M44 33C33 17 11 14 9 27C7 39 27 42 44 35Z"
        fill="url(#bowLeft)"
        stroke="#7f1d32"
        strokeWidth="1"
      />
      <path
        d="M46 33C57 17 79 14 81 27C83 39 63 42 46 35Z"
        fill="url(#bowRight)"
        stroke="#7f1d32"
        strokeWidth="1"
      />
      <rect x="39.5" y="27.5" width="11" height="11" rx="3.5" fill="#7a1c30" />
      <defs>
        <linearGradient id="bowLeft" x1="9" y1="20" x2="44" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#882138" />
          <stop offset="100%" stopColor="#4c101d" />
        </linearGradient>
        <linearGradient id="bowRight" x1="81" y1="20" x2="46" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#882138" />
          <stop offset="100%" stopColor="#4c101d" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export default function PolaroidScrapbookGrid({
  items,
  onSelectPhoto
}: PolaroidScrapbookGridProps) {
  if (!items.length) return null;

  // Offset slightly from index 2 if enough photos exist so 3x3 shows fresh memories while still looping if fewer
  const startOffset = items.length > 9 ? 3 : 0;
  const nineItems: CollagePhotoItem[] = Array.from({ length: 9 }, (_, idx) => {
    const base = items[(startOffset + idx) % items.length];
    return base;
  });

  return (
    <section
      aria-label="Juntos siempre"
      className="relative w-full bg-black px-4 py-8 sm:px-6 sm:py-10"
    >
      <div className="mx-auto max-w-[1000px]">
        {/* Romantic Heading: "Juntos siempre" */}
        <div className="mb-8 flex flex-col items-center text-center sm:mb-10">
          <span className="font-handwriting text-2xl text-zinc-300 sm:text-3xl">
            Cada instante juntos nos hace crecer ♡
          </span>
          <h2 className="mt-1 font-editorial text-4xl font-semibold tracking-wide text-white italic sm:text-5xl">
            Juntos siempre
          </h2>
        </div>

        {/* Snug 3 ROWS x 3 COLUMNS Scrapbook Polaroid Grid */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 md:gap-x-4 md:gap-y-6 lg:gap-x-5 lg:gap-y-7">
          {nineItems.map((photo, idx) => {
            const tiltClass = CARD_ROTATIONS[idx % CARD_ROTATIONS.length];
            const tapeTilt = TAPE_ROTATIONS[idx % TAPE_ROTATIONS.length];
            const noteBadge = SCRAPBOOK_NOTES[idx];
            const hasCrimsonHeart = idx === 1 || idx === 4 || idx === 6;
            const hasSketchHearts = idx === 2 || idx === 7;
            const hasCornerBow = idx === 8;

            return (
              <div key={`${photo.id}-slot-${idx}`} className="relative flex items-center justify-center">
                <article
                  onClick={() => onSelectPhoto(photo)}
                  role="button"
                  tabIndex={0}
                  aria-label={photo.polaroidNote || photo.title}
                  onKeyDown={e => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectPhoto(photo);
                    }
                  }}
                  className={`group relative w-full max-w-[320px] cursor-pointer bg-white p-2.5 pb-4 text-zinc-900 shadow-[0_16px_36px_rgba(0,0,0,0.88)] transition-transform duration-300 ease-out hover:z-20 hover:-translate-y-1 hover:scale-[1.02] sm:p-3 sm:pb-5 ${tiltClass}`}
                >
                  {/* Top Translucent Washi Tape */}
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute -top-2.5 left-1/2 z-20 h-5 w-22 -translate-x-1/2 border border-white/40 bg-zinc-200/55 shadow-sm backdrop-blur-[2px] ${tapeTilt}`}
                  />

                  {/* Photo / Video Well */}
                  <div className="relative aspect-[4/4.4] w-full overflow-hidden bg-zinc-900 ring-1 ring-black/10">
                    {photo.mediaType === 'video' ? (
                      <>
                        <img src={photo.img} alt="Vídeo" loading="lazy" decoding="async" draggable={false}
                          className="h-full w-full object-cover"
                        />
                        <div className="pointer-events-none absolute top-2.5 left-2.5 flex h-7 w-7 items-center justify-center rounded-full bg-black/70 text-white">
                          <Play className="h-3.5 w-3.5 fill-white" />
                        </div>
                      </>
                    ) : (
                      <img
                        src={photo.img}
                        alt={photo.title}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover"
                      />
                    )}

                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-amber-950/12 via-transparent to-white/10"
                    />

                    {idx % 3 === 1 ? (
                      <DoubleSketchHearts className="absolute top-2 right-2 h-6 w-8 text-white/80 drop-shadow" />
                    ) : null}
                  </div>

                  {/* White Polaroid Bottom Chin */}
                  <div className="mt-3 flex min-h-[62px] flex-col items-center justify-center gap-0.5 px-1.5 text-center">
                    <p className="font-montserrat text-[13px] leading-tight font-bold tracking-wide text-zinc-900 uppercase sm:text-sm">
                      {photo.title}
                    </p>
                    <p className="font-handwriting text-[18px] leading-tight font-semibold text-zinc-700 sm:text-[20px]">
                      {photo.subtitle || photo.polaroidNote}
                    </p>
                  </div>

                  {noteBadge ? (
                    <div
                      aria-hidden="true"
                      className={`pointer-events-none absolute z-30 rounded-sm border border-rose-200/60 bg-[#f6e6e8] px-2 py-1 text-center shadow-[0_8px_20px_rgba(0,0,0,0.55)] ${noteBadge.positionClass}`}
                    >
                      <p className="font-handwriting whitespace-pre-line text-[14px] leading-tight font-semibold text-[#5a222b]">
                        {noteBadge.text}
                      </p>
                    </div>
                  ) : null}

                  {hasCrimsonHeart ? (
                    <div
                      aria-hidden="true"
                      className={`pointer-events-none absolute z-30 ${
                        idx === 4 ? '-right-2.5 -bottom-2.5 rotate-12' : '-top-2.5 -left-2 -rotate-12'
                      }`}
                    >
                      <Heart className="h-6 w-6 fill-[#6d1d2a] text-[#53131e] drop-shadow-[0_4px_10px_rgba(0,0,0,0.65)]" />
                    </div>
                  ) : null}

                  {hasSketchHearts ? (
                    <DoubleSketchHearts className="absolute -right-4 -bottom-3.5 z-20 h-7 w-9 text-white/75" />
                  ) : null}

                  {hasCornerBow ? (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -right-4 -bottom-5 z-30 rotate-[-8deg]"
                    >
                      <SatinRibbonBow />
                    </div>
                  ) : null}
                </article>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
