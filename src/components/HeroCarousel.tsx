import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MediaPreview } from './MediaPreview';
import { isHorizonTogetherPhoto, type CollagePhotoItem, type AlbumSection } from '../data/photos';

interface HeroCarouselProps {
  items: CollagePhotoItem[];
  category: AlbumSection;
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

function coverRatio(item: CollagePhotoItem) {
  return item.width > 0 && item.height > 0 ? item.width / item.height : 2 / 3;
}

export default function HeroCarousel({ items, category, onSelectPhoto }: HeroCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [desktop, setDesktop] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(min-width: 64rem)').matches
  );
  const dragStartXRef = useRef<number | null>(null);
  const didDragRef = useRef(false);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 64rem)');
    const update = () => setDesktop(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  // Start with the category video, skip Horizonte Juntos on the principal card, keep up to 9 memories
  const heroPool = useMemo(() => {
    if (!items.length) return [];
    const visible = items.filter(item => !isHorizonTogetherPhoto(item));
    const source = visible.length ? visible : items;
    const firstVideo = source.find(item => item.mediaType === 'video');
    const ordered = firstVideo ? [firstVideo, ...source.filter(item => item !== firstVideo)] : source;
    return ordered.slice(0, 9);
  }, [items]);

  const total = heroPool.length;
  const safeActive = total > 0 ? ((activeIndex % total) + total) % total : 0;
  const activeItem = heroPool[safeActive];

  const goToIndex = useCallback(
    (nextIdx: number) => {
      if (total <= 1) return;
      const wrapped = ((nextIdx % total) + total) % total;
      setActiveIndex(wrapped);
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

  // Reserve a stable row for the tallest cover so the caption stays put when swiping.
  const stageRatio = Math.max(9 / 16, Math.min(1, ...heroPool.map(coverRatio)));

  return (
    <section
      aria-label={`Hero de ${category}`}
      className="flex w-full touch-pan-y flex-col items-center overflow-hidden bg-black pt-8 pb-8 md:pt-6 md:pb-10"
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
      <div className="hero-stage relative select-none" style={{ aspectRatio: stageRatio }}>
        {heroPool.map((item, idx) => {
          const offset = getCircularOffset(idx, safeActive, total);
          const visible = desktop ? offset >= -2 && offset <= 3 : Math.abs(offset) <= 1;
          if (!visible) return null;
          const isCenter = offset === 0;
          const ratio = coverRatio(item);
          const select = () => isCenter ? onSelectPhoto(item) : goToIndex(idx);

          return (
            <article
              key={item.id}
              data-offset={offset}
              role="button"
              tabIndex={0}
              aria-label={isCenter ? `${item.title} - ${item.subtitle}` : item.title}
              onClick={() => {
                if (!didDragRef.current) select();
                didDragRef.current = false;
              }}
              onKeyDown={event => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  select();
                }
              }}
              className="hero-slide absolute inset-0 flex cursor-pointer items-center justify-center outline-offset-4"
            >
              <div
                className="media-card box-content overflow-hidden rounded-[5px] border-[3px] border-white bg-zinc-950 md:border-4"
                style={{ aspectRatio: ratio, width: `min(100%, ${ratio * 100}cqh)` }}
              >
                <MediaPreview photo={item} priority autoplay={isCenter} showPlayIcon={false} />
              </div>
            </article>
          );
        })}
      </div>

      <div key={activeItem.id} aria-live="polite" aria-atomic="true"
        className="font-montserrat mt-5 w-full max-w-md px-6 text-center wrap-anywhere">
        <span className="animate-hero-tag block text-[11px] font-semibold tracking-wider text-zinc-400">
          {activeItem.tag}
        </span>
        <h2 className="animate-hero-title mt-1 text-xl leading-tight font-extrabold tracking-[0.06em] uppercase lg:text-[22px]">
          {activeItem.title}
        </h2>
        <div className="animate-hero-line mx-auto my-2 h-0.5 w-8 bg-white" />
        <p className="animate-hero-subtitle min-h-[2.8em] text-[13px] leading-snug text-pretty text-zinc-300 sm:text-sm">
          {activeItem.subtitle}
        </p>
      </div>

      <div className="mt-1 flex items-center justify-center">
        {heroPool.map((item, idx) => (
          <button
            key={item.id}
            type="button"
            onClick={() => goToIndex(idx)}
            aria-label={`Ir a recuerdo ${idx + 1}: ${item.title}`}
            aria-current={idx === safeActive ? 'true' : undefined}
            className="group grid h-11 w-8 cursor-pointer place-items-center"
          >
            <span aria-hidden="true" className="h-1.5 w-5 -skew-x-[25deg] bg-white/30 transition-[width,background-color] duration-300 group-hover:bg-white/65 group-aria-current:w-7 group-aria-current:bg-white motion-reduce:transition-none" />
          </button>
        ))}
      </div>
    </section>
  );
}
