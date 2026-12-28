import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Play } from 'lucide-react';
import { isHorizonTogetherPhoto, type CollagePhotoItem, type PhotoCategory } from '../data/photos';

interface HeroCarouselProps {
  items: CollagePhotoItem[];
  category: PhotoCategory;
  onSelectPhoto: (photo: CollagePhotoItem) => void;
}

function getCircularOffset(index: number, activeIndex: number, total: number): number {
  if (total <= 0) return 0;
  let diff = index - activeIndex;
  const half = Math.floor(total / 2);
  if (diff > half) diff -= total;
  if (diff < -half) diff += total;
  return diff;
}

export default function HeroCarousel({ items, category, onSelectPhoto }: HeroCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [animTick, setAnimTick] = useState(0);
  const [isMobile, setIsMobile] = useState(false);
  const dragStartXRef = useRef<number | null>(null);
  const didDragRef = useRef(false);

  // Start with the category video, skip Horizonte Juntos on the principal card, keep up to 9 memories
  const heroPool = useMemo(() => {
    if (!items.length) return [];
    const visible = items.filter(item => !isHorizonTogetherPhoto(item));
    const source = visible.length ? visible : items;
    const videos = source.filter(item => item.mediaType === 'video');
    const photos = source.filter(item => item.mediaType !== 'video');
    const ordered = [...videos, ...photos];
    const subset = ordered.slice(0, Math.min(ordered.length, 9));
    if (subset.length >= 5) return subset;
    return Array.from({ length: 5 }, (_, i) => subset[i % subset.length]);
  }, [items]);

  useEffect(() => {
    setActiveIndex(0);
    setAnimTick(t => t + 1);
  }, [category]);

  useEffect(() => {
    const checkViewport = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkViewport();
    window.addEventListener('resize', checkViewport, { passive: true });
    return () => window.removeEventListener('resize', checkViewport);
  }, []);

  const total = heroPool.length;
  const safeActive = total > 0 ? ((activeIndex % total) + total) % total : 0;
  const activeItem = heroPool[safeActive];

  const goToIndex = useCallback(
    (nextIdx: number) => {
      if (total <= 1) return;
      const wrapped = ((nextIdx % total) + total) % total;
      setActiveIndex(wrapped);
      setAnimTick(t => t + 1);
    },
    [total]
  );

  const handleStep = useCallback(
    (dir: number) => {
      goToIndex(safeActive + dir);
    },
    [goToIndex, safeActive]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (document.querySelector('[role="dialog"]')) return;
      if (e.key === 'ArrowLeft') handleStep(-1);
      if (e.key === 'ArrowRight') handleStep(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleStep]);

  if (!heroPool.length) return null;

  const getCardTransformStyle = (offset: number): CSSProperties => {
    if (isMobile) {
      if (offset === 0) {
        return {
          transform: 'translate3d(-50%, -50%, 40px) rotateY(0deg) scale(1)',
          zIndex: 30,
          opacity: 1
        };
      }
      if (Math.abs(offset) === 1) {
        const sign = offset < 0 ? -1 : 1;
        return {
          transform: `translate3d(calc(-50% + ${sign * 66}%), -50%, -30px) rotateY(${-sign * 26}deg) scale(0.84)`,
          zIndex: 20,
          opacity: 0.78
        };
      }
      const sign = offset < 0 ? -1 : 1;
      return {
        transform: `translate3d(calc(-50% + ${sign * 115}%), -50%, -120px) rotateY(${-sign * 34}deg) scale(0.68)`,
        zIndex: 5,
        opacity: 0,
        pointerEvents: 'none'
      };
    }

    if (offset === 0) {
      return {
        transform: 'translate3d(-50%, -50%, 55px) rotateY(0deg) scale(1)',
        zIndex: 30,
        opacity: 1
      };
    }
    if (Math.abs(offset) === 1) {
      const sign = offset < 0 ? -1 : 1;
      return {
        transform: `translate3d(calc(-50% + ${sign * 88}%), -50%, -20px) rotateY(${-sign * 25}deg) scale(0.86)`,
        zIndex: 20,
        opacity: 0.9
      };
    }
    if (Math.abs(offset) === 2) {
      const sign = offset < 0 ? -1 : 1;
      return {
        transform: `translate3d(calc(-50% + ${sign * 162}%), -50%, -95px) rotateY(${-sign * 33}deg) scale(0.73)`,
        zIndex: 10,
        opacity: 0.7
      };
    }

    const sign = offset < 0 ? -1 : 1;
    return {
      transform: `translate3d(calc(-50% + ${sign * 210}%), -50%, -180px) rotateY(${-sign * 38}deg) scale(0.58)`,
      zIndex: 1,
      opacity: 0,
      pointerEvents: 'none'
    };
  };

  return (
    <section
      aria-label={`Hero de ${category}`}
      className="relative flex w-full flex-col items-center justify-center overflow-hidden bg-black pt-4 pb-8 sm:pt-6 sm:pb-10"
      onPointerDown={e => {
        dragStartXRef.current = e.clientX;
        didDragRef.current = false;
      }}
      onPointerUp={e => {
        if (dragStartXRef.current === null) return;
        const dx = e.clientX - dragStartXRef.current;
        if (Math.abs(dx) > 44) {
          didDragRef.current = true;
          handleStep(dx < 0 ? 1 : -1);
        }
        dragStartXRef.current = null;
      }}
      onPointerCancel={() => {
        dragStartXRef.current = null;
      }}
    >
      {/* Lightweight atmospheric wash behind the active card */}
      {activeItem ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden opacity-20"
        >
          <img
            src={activeItem.img}
            alt=""
            decoding="async"
            className="h-full w-full scale-110 object-cover blur-[18px]"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black via-black/70 to-black" />
        </div>
      ) : null}

      {/* 5-Card 3D Perspective Fan Stage */}
      <div
        className="relative mx-auto h-[420px] w-full max-w-[1380px] select-none sm:h-[480px] lg:h-[520px]"
        style={{
          perspective: '1250px',
          perspectiveOrigin: '50% 50%'
        }}
      >
        <div className="relative h-full w-full [transform-style:preserve-3d]">
          {heroPool.map((item, idx) => {
            const offset = getCircularOffset(idx, safeActive, total);
            const isCenter = offset === 0;
            const isVisible = Math.abs(offset) <= (isMobile ? 1 : 2);
            const style = getCardTransformStyle(offset);

            return (
              <article
                key={item.id + idx}
                style={style}
                onClick={() => {
                  if (didDragRef.current) {
                    didDragRef.current = false;
                    return;
                  }
                  if (isCenter) {
                    onSelectPhoto(item);
                  } else {
                    goToIndex(idx);
                  }
                }}
                role="button"
                tabIndex={isVisible ? 0 : -1}
                aria-label={isCenter ? `${item.title} - ${item.subtitle}` : item.title}
                onKeyDown={e => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    if (isCenter) onSelectPhoto(item);
                    else goToIndex(idx);
                  }
                }}
                className="group absolute top-1/2 left-1/2 h-[385px] w-[254px] cursor-pointer outline-none transition-[transform,opacity] duration-[420ms] ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform sm:h-[445px] sm:w-[294px] lg:h-[485px] lg:w-[324px]"
              >
                <div
                  className={`relative h-full w-full overflow-hidden rounded-lg bg-white p-[4px] ${
                    isCenter
                      ? 'shadow-[0_22px_48px_rgba(0,0,0,0.88)]'
                      : 'shadow-[0_14px_32px_rgba(0,0,0,0.78)]'
                  }`}
                >
                  <div className="relative h-full w-full overflow-hidden rounded-[5px] bg-zinc-950">
                    {item.mediaType === 'video' ? (
                      <>
                        <img src={item.img} alt="Vídeo" loading="lazy" decoding="async" draggable={false}
                          className={`h-full w-full object-cover ${
                            isCenter ? 'opacity-100' : 'opacity-80'
                          }`}
                        />
                        {isCenter ? (
                          <div className="pointer-events-none absolute top-3 right-3 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-black/70 text-white">
                            <Play className="h-3.5 w-3.5 fill-white" />
                          </div>
                        ) : null}
                      </>
                    ) : (
                      <img
                        src={item.img}
                        alt={item.title}
                        draggable={false}
                        decoding="async"
                        className={`h-full w-full object-cover ${
                          isCenter ? 'opacity-100' : 'opacity-80'
                        }`}
                      />
                    )}

                    {/* ONLY THE PRINCIPAL CENTER CARD SHOWS BOTTOM ANIMATED TEXT */}
                    {isCenter ? (
                      <>
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/95 via-black/45 to-transparent"
                        />

                        <div className="absolute inset-x-0 bottom-0 z-10 flex flex-col justify-end p-4 sm:p-5">
                          <div key={`active-caption-${item.id}-${animTick}`} className="text-left">
                            <span className="animate-hero-tag mb-2 inline-block rounded-md border border-white/30 bg-white/12 px-2.5 py-0.5 font-montserrat text-[10px] font-semibold tracking-wider text-white">
                              {item.tag}
                            </span>

                            <h2 className="animate-hero-title font-montserrat text-lg leading-tight font-extrabold tracking-[0.06em] text-white uppercase drop-shadow-[0_2px_12px_rgba(0,0,0,0.8)] sm:text-xl lg:text-[22px]">
                              {item.title}
                            </h2>

                            <div className="animate-hero-line my-2.5 h-[2px] w-11 rounded-full bg-white" />

                            <p className="animate-hero-subtitle min-h-[2.4em] font-montserrat text-xs leading-snug font-normal text-zinc-100 sm:text-[13px]">
                              {item.subtitle}
                            </p>
                          </div>
                        </div>
                      </>
                    ) : null}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Bottom Indicator Dots */}
      <div className="relative z-20 mt-3 flex items-center justify-center gap-2">
        {heroPool.map((item, idx) => {
          const active = idx === safeActive;
          return (
            <button
              key={`dot-${item.id}-${idx}`}
              type="button"
              onClick={() => goToIndex(idx)}
              aria-label={`Ir a recuerdo ${idx + 1}: ${item.title}`}
              className={`cursor-pointer rounded-full transition-all duration-300 ${
                active
                  ? 'h-2.5 w-2.5 scale-110 bg-white shadow-[0_0_12px_rgba(255,255,255,0.85)]'
                  : 'h-2 w-2 bg-white/30 hover:bg-white/65'
              }`}
            />
          );
        })}
      </div>
    </section>
  );
}
