import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties
} from 'react';
import { Maximize2, Play } from 'lucide-react';
import type { CollagePhotoItem, FrameStyleMode, MatDisposition } from '../data/photos';

export interface MasonryDriftWallProps {
  items: CollagePhotoItem[];
  frameStyle?: FrameStyleMode;
  isPaused?: boolean;
  is3DView?: boolean;
  speed?: number;
  onSelectPhoto?: (photo: CollagePhotoItem) => void;
}

interface PlacedCard {
  photo: CollagePhotoItem;
  cardWidth: number;
  imageWidth: number;
  imageHeight: number;
  padTop: number;
  padSide: number;
  padBottom: number;
  frameBorder: number;
  cardHeight: number;
  gapBottom: number;
  slotHeight: number;
}

interface ColumnLayout {
  colWidth: number;
  cards: PlacedCard[];
  copyHeight: number;
  copies: number;
  speedFactor: number;
}

const UPWARD_SPEED_FACTORS = [0.88, 1.12, 0.96, 0.82, 1.18, 0.93, 1.06, 0.9];

function getMatPadding(disposition: MatDisposition, frameStyle: FrameStyleMode) {
  const frameBorder = frameStyle === 'galeria' ? 2 : 1;
  switch (disposition) {
    case 'polaroid':
      return { padTop: 7, padSide: 7, padBottom: 42, frameBorder };
    case 'editorial':
      return { padTop: 8, padSide: 8, padBottom: 40, frameBorder };
    case 'panoramic':
      return { padTop: 7, padSide: 8, padBottom: 40, frameBorder };
    case 'classic':
    default:
      return { padTop: 7, padSide: 7, padBottom: 40, frameBorder };
  }
}

export default function MasonryDriftWall({
  items,
  frameStyle = 'blanco',
  isPaused = false,
  is3DView = true,
  speed = 36,
  onSelectPhoto
}: MasonryDriftWallProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const planeRef = useRef<HTMLDivElement>(null);
  const trackRefs = useRef<(HTMLDivElement | null)[]>([]);
  const rafRef = useRef<number | null>(null);

  const offsetsRef = useRef<number[]>([]);
  const velocitiesRef = useRef<number[]>([]);
  const hoveredColRef = useRef<number>(-1);
  const activeTileRef = useRef<HTMLElement | null>(null);
  const pointerRef = useRef({ x: 0, y: 0 });
  const pointerDampedRef = useRef({ x: 0, y: 0 });
  const lastClientPosRef = useRef<{ x: number; y: number } | null>(null);
  const lastHitCheckRef = useRef(0);
  const lastTsRef = useRef<number | null>(null);
  const visibleRef = useRef(true);

  const [viewport, setViewport] = useState({ width: 1440, height: 820 });

  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      setViewport({
        width: Math.max(360, Math.round(rect.width)),
        height: Math.max(420, Math.round(rect.height))
      });
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    const io = new IntersectionObserver(
      entries => {
        visibleRef.current = entries.some(entry => entry.isIntersecting);
      },
      { threshold: 0.08 }
    );
    io.observe(el);
    return () => {
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  const { colWidths, colGap, planeHeight } = useMemo(() => {
    const w = viewport.width;
    const h = viewport.height;
    let baseCols: number[];
    if (w < 640) {
      baseCols = [168, 186, 172, 180];
    } else if (w < 1024) {
      baseCols = [205, 232, 198, 238, 212];
    } else if (w < 1560) {
      baseCols = [228, 260, 218, 268, 236, 250];
    } else {
      baseCols = [232, 262, 224, 270, 240, 256, 234];
    }
    const gap = w < 640 ? 6 : 8;
    const rawTotal = baseCols.reduce((acc, cw) => acc + cw, 0) + gap * (baseCols.length - 1);
    const desiredWidth = w * (is3DView ? 1.38 : 1.06);
    const scale = Math.max(0.82, desiredWidth / rawTotal);
    return {
      colWidths: baseCols.map(cw => Math.round(cw * scale)),
      colGap: gap,
      planeHeight: Math.round(h * 2.5)
    };
  }, [viewport.width, viewport.height, is3DView]);

  const enrichedPool = useMemo<CollagePhotoItem[]>(() => {
    if (!items.length) return [];
    const minNeeded = Math.max(colWidths.length * 6, 36);
    const mats: MatDisposition[] = ['polaroid', 'editorial', 'classic', 'panoramic'];
    const totalCount = Math.max(items.length, minNeeded);
    const expanded: CollagePhotoItem[] = [];
    for (let i = 0; i < totalCount; i++) {
      const base = items[i % items.length];
      expanded.push({
        ...base,
        matDisposition: mats[i % mats.length]
      });
    }
    return expanded;
  }, [items, colWidths.length]);

  const columnsLayout = useMemo<ColumnLayout[]>(() => {
    const colCount = colWidths.length;
    const buckets: PlacedCard[][] = Array.from({ length: colCount }, () => []);
    const heights = new Array<number>(colCount).fill(0);

    enrichedPool.forEach((photo, idx) => {
      let targetCol = 0;
      if (idx < colCount) {
        targetCol = idx;
      } else {
        let minH = Infinity;
        for (let c = 0; c < colCount; c++) {
          if (heights[c] < minH - 0.5) {
            minH = heights[c];
            targetCol = c;
          }
        }
      }

      const colW = colWidths[targetCol];
      const cardWidth = colW;
      const { padTop, padSide, padBottom, frameBorder } = getMatPadding(
        photo.matDisposition,
        frameStyle
      );
      const imageWidth = Math.max(104, cardWidth - (padSide + frameBorder) * 2);
      const rawAspect = photo.height / Math.max(1, photo.width);
      const aspectTweak = idx >= items.length ? (idx % 3 === 0 ? 1.08 : idx % 3 === 1 ? 0.92 : 1.0) : 1.0;
      const clampedAspect = Math.max(0.65, Math.min(1.45, rawAspect * aspectTweak));
      const imageHeight = Math.max(114, Math.round(imageWidth * clampedAspect));

      const cardHeight = frameBorder * 2 + padTop + imageHeight + padBottom;
      const gapBottom = colGap;
      const slotHeight = cardHeight + gapBottom;

      buckets[targetCol].push({
        photo,
        cardWidth,
        imageWidth,
        imageHeight,
        padTop,
        padSide,
        padBottom,
        frameBorder,
        cardHeight,
        gapBottom,
        slotHeight
      });
      heights[targetCol] += slotHeight;
    });

    return buckets.map((cards, c) => {
      const copyHeight = Math.max(260, cards.reduce((sum, card) => sum + card.slotHeight, 0));
      const copies = Math.max(3, Math.ceil((planeHeight + copyHeight) / copyHeight) + 1);
      return {
        colWidth: colWidths[c],
        cards,
        copyHeight,
        copies,
        speedFactor: UPWARD_SPEED_FACTORS[c % UPWARD_SPEED_FACTORS.length]
      };
    });
  }, [enrichedPool, colWidths, colGap, frameStyle, planeHeight, items.length]);

  useEffect(() => {
    offsetsRef.current = columnsLayout.map((col, c) => {
      const existing = offsetsRef.current[c];
      if (typeof existing === 'number' && !Number.isNaN(existing)) {
        return ((existing % col.copyHeight) + col.copyHeight) % col.copyHeight;
      }
      return Math.round(col.copyHeight * ((c * 0.37 + 0.14) % 1));
    });
    velocitiesRef.current = columnsLayout.map(col => speed * col.speedFactor);
  }, [columnsLayout, speed]);

  const tiltDeg = is3DView ? 8 : 0;
  const turnDeg = is3DView ? -5 : 0;
  const depthPx = is3DView ? 36 : 0;
  const planeScale = is3DView ? 1.12 : 1.02;
  const parallaxStrength = is3DView ? 0.28 : 0.18;

  const applyPlaneTransform = useCallback(
    (px: number, py: number) => {
      const plane = planeRef.current;
      if (!plane) return;
      plane.style.transform =
        `translate(-50%, -50%) scale(${planeScale}) ` +
        `rotateX(${(tiltDeg + py).toFixed(2)}deg) ` +
        `rotateY(${(turnDeg + px).toFixed(2)}deg) ` +
        `translateZ(${-depthPx}px)`;
    },
    [planeScale, tiltDeg, turnDeg, depthPx]
  );

  const setActiveTile = useCallback((tile: HTMLElement | null) => {
    if (activeTileRef.current === tile) return;
    if (activeTileRef.current) activeTileRef.current.classList.remove('is-tile-active');
    activeTileRef.current = tile;
    hoveredColRef.current = tile ? Number(tile.dataset.col ?? -1) : -1;
    if (tile) tile.classList.add('is-tile-active');
  }, []);

  const updateHoveredTileAtPoint = useCallback((clientX: number, clientY: number) => {
    const hit = document.elementFromPoint(clientX, clientY);
    const tile = hit && hit.closest ? (hit.closest('[data-tile-id]') as HTMLElement | null) : null;
    setActiveTile(tile);
  }, [setActiveTile]);

  useEffect(() => {
    const animate = (ts: number) => {
      if (!visibleRef.current) {
        lastTsRef.current = ts;
        rafRef.current = requestAnimationFrame(animate);
        return;
      }

      if (lastTsRef.current === null) lastTsRef.current = ts;
      const dt = Math.min(0.05, Math.max(0, (ts - lastTsRef.current) / 1000));
      lastTsRef.current = ts;

      const maxTilt = parallaxStrength * 8;
      const targetX = pointerRef.current.x * maxTilt;
      const targetY = -pointerRef.current.y * maxTilt;
      const damp = 1 - Math.exp(-dt / 0.16);
      pointerDampedRef.current.x += (targetX - pointerDampedRef.current.x) * damp;
      pointerDampedRef.current.y += (targetY - pointerDampedRef.current.y) * damp;
      applyPlaneTransform(pointerDampedRef.current.x, pointerDampedRef.current.y);

      if (lastClientPosRef.current && ts - lastHitCheckRef.current > 48) {
        lastHitCheckRef.current = ts;
        updateHoveredTileAtPoint(lastClientPosRef.current.x, lastClientPosRef.current.y);
      }

      for (let c = 0; c < columnsLayout.length; c++) {
        const col = columnsLayout[c];
        if (!col) continue;

        let speedMultiplier = 1;
        if (isPaused) {
          speedMultiplier = 0;
        } else if (hoveredColRef.current === c) {
          speedMultiplier = 0.42;
        }

        const targetVel = speed * col.speedFactor * speedMultiplier;
        const ease = 1 - Math.exp(-dt / (speedMultiplier < 1 ? 0.16 : 0.28));
        const currentVel = velocitiesRef.current[c] ?? targetVel;
        const nextVel = currentVel + (targetVel - currentVel) * ease;
        velocitiesRef.current[c] = nextVel;

        let nextOffset = (offsetsRef.current[c] ?? 0) + nextVel * dt;
        nextOffset = ((nextOffset % col.copyHeight) + col.copyHeight) % col.copyHeight;
        offsetsRef.current[c] = nextOffset;

        const trackEl = trackRefs.current[c];
        if (trackEl) {
          trackEl.style.transform = `translate3d(0, ${-nextOffset.toFixed(2)}px, 0)`;
        }
      }

      rafRef.current = requestAnimationFrame(animate);
    };

    rafRef.current = requestAnimationFrame(animate);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      lastTsRef.current = null;
    };
  }, [columnsLayout, isPaused, speed, parallaxStrength, applyPlaneTransform, updateHoveredTileAtPoint]);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    pointerRef.current = {
      x: (e.clientX - rect.left) / rect.width - 0.5,
      y: (e.clientY - rect.top) / rect.height - 0.5
    };
    lastClientPosRef.current = { x: e.clientX, y: e.clientY };
  }, []);

  const handlePointerLeave = useCallback(() => {
    pointerRef.current = { x: 0, y: 0 };
    lastClientPosRef.current = null;
    setActiveTile(null);
  }, [setActiveTile]);

  const wallMaskStyle: CSSProperties = useMemo(() => {
    const verticalMask =
      'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.38) 5%, rgba(0,0,0,0.9) 12%, #000 18%, #000 82%, rgba(0,0,0,0.9) 88%, rgba(0,0,0,0.38) 95%, transparent 100%)';
    return {
      perspective: '1280px',
      perspectiveOrigin: '50% 50%',
      WebkitMaskImage: verticalMask,
      maskImage: verticalMask
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full select-none overflow-hidden bg-black"
      style={wallMaskStyle}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      role="region"
      aria-label="Collage fotográfico en movimiento continuo"
    >
      <div
        ref={planeRef}
        className="absolute top-1/2 left-1/2 flex flex-row items-stretch [transform-origin:50%_50%] will-change-transform"
        style={{
          gap: `${colGap}px`,
          height: `${planeHeight}px`
        }}
      >
        {columnsLayout.map((col, c) => {
          const copyArray = Array.from({ length: col.copies });
          return (
            <div
              key={`masonry-col-${c}`}
              className="relative flex-none"
              style={{
                width: `${col.colWidth}px`,
                height: `${planeHeight}px`
              }}
            >
              <div
                ref={el => {
                  trackRefs.current[c] = el;
                }}
                className="absolute top-0 left-0 flex w-full flex-col will-change-transform"
              >
                {copyArray.map((_, copyIdx) =>
                  col.cards.map((card, cardIdx) => {
                    const tileId = `tile-${c}-${copyIdx}-${cardIdx}-${card.photo.id}`;

                    return (
                      <div
                        key={tileId}
                        data-tile-id={tileId}
                        data-col={c}
                        role="button"
                        tabIndex={0}
                        aria-label={`${card.photo.title}. ${card.photo.subtitle || card.photo.polaroidNote}`}
                        onClick={() => onSelectPhoto?.(card.photo)}
                        onKeyDown={e => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onSelectPhoto?.(card.photo);
                          }
                        }}
                        className="masonry-tile group/tile relative flex-none cursor-pointer self-center outline-none"
                        style={{
                          width: `${card.cardWidth}px`,
                          height: `${card.cardHeight}px`,
                          marginBottom: `${card.gapBottom}px`
                        }}
                      >
                        <div
                          className="masonry-tile-frame relative h-full w-full rounded-[4px] border border-white bg-white opacity-[0.95] shadow-[0_14px_28px_-12px_rgba(0,0,0,0.88)]"
                          style={{ padding: `${card.frameBorder}px` }}
                        >
                          <div
                            className="relative flex h-full w-full flex-col justify-between rounded-[3px] bg-white text-zinc-900"
                            style={{
                              paddingTop: `${card.padTop}px`,
                              paddingLeft: `${card.padSide}px`,
                              paddingRight: `${card.padSide}px`,
                              paddingBottom: `${Math.max(6, card.padBottom - 28)}px`
                            }}
                          >
                            <div
                              className="relative w-full overflow-hidden rounded-[2px] bg-zinc-900 ring-1 ring-black/12"
                              style={{ height: `${card.imageHeight}px` }}
                            >
                              {card.photo.mediaType === 'video' ? (
                                <>
                                  <img
                                    src={card.photo.img}
                                    alt="Vídeo"
                                    loading="lazy"
                                    decoding="async"
                                    draggable={false}
                                    className="masonry-tile-media block h-full w-full object-cover"
                                  />
                                  <div className="pointer-events-none absolute top-2 left-2 flex h-6 w-6 items-center justify-center rounded-full bg-black/70 text-white">
                                    <Play className="h-3 w-3 fill-white" />
                                  </div>
                                </>
                              ) : (
                                <img
                                  src={card.photo.img}
                                  alt={card.photo.title}
                                  loading="lazy"
                                  decoding="async"
                                  draggable={false}
                                  className="masonry-tile-media block h-full w-full object-cover"
                                />
                              )}

                              <div className="masonry-tile-expand pointer-events-none absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full bg-black/70 text-white opacity-0">
                                <Maximize2 className="h-3 w-3" />
                              </div>
                            </div>

                            <div className="flex min-h-[30px] flex-col justify-center gap-0.5 pt-1">
                              <span className="font-montserrat truncate text-[10px] font-bold tracking-wide text-zinc-900 uppercase">
                                {card.photo.title}
                              </span>
                              <span className="font-handwriting truncate text-[13px] font-semibold text-zinc-700">
                                {card.photo.subtitle || card.photo.polaroidNote}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
