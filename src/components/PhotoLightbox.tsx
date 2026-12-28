import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { formatCapturedDate, type CollagePhotoItem } from '../data/photos';

interface PhotoLightboxProps {
  photo: CollagePhotoItem | null;
  photos: CollagePhotoItem[];
  onClose: () => void;
  onSelect: (photo: CollagePhotoItem) => void;
}

export default function PhotoLightbox({
  photo,
  photos,
  onClose,
  onSelect
}: PhotoLightboxProps) {

  const currentIndex = photo ? photos.findIndex(p => p.id === photo.id) : -1;

  const handleStep = (dir: number) => {
    if (!photos.length || currentIndex < 0) return;
    const nextIdx = (currentIndex + dir + photos.length) % photos.length;
    onSelect(photos[nextIdx]);
  };



  useEffect(() => {
    if (!photo) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') handleStep(1);
      if (e.key === 'ArrowLeft') handleStep(-1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (!photo || typeof document === 'undefined') return null;

  const displayDate = formatCapturedDate(photo.capturedDate);

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8"
      role="dialog"
      aria-modal="true"
      aria-label={photo.polaroidNote || photo.title}
    >
      {/* Pure Black Blurred Backdrop */}
      <div
        className="absolute inset-0 bg-black/92 backdrop-blur-lg transition-opacity"
        onClick={onClose}
      />

      {/* Close Button */}
      <button
        type="button"
        onClick={onClose}
        aria-label="Cerrar vista ampliada"
        className="absolute top-4 right-4 z-20 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-black/80 text-white transition hover:border-white/50 hover:bg-white hover:text-black"
      >
        <X className="h-5 w-5" />
      </button>

      {/* Prev / Next Navigation */}
      {photos.length > 1 ? (
        <>
          <button
            type="button"
            onClick={() => handleStep(-1)}
            aria-label="Anterior"
            className="absolute top-1/2 left-3 z-20 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-black/80 text-white transition hover:border-white/50 hover:bg-white hover:text-black sm:left-6"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => handleStep(1)}
            aria-label="Siguiente"
            className="absolute top-1/2 right-3 z-20 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-black/80 text-white transition hover:border-white/50 hover:bg-white hover:text-black sm:right-6"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </>
      ) : null}

      {/* Crisp White Framed Container: ONLY Message & Metadata Date (No category / Delia & Jose tags) */}
      <div className="relative z-10 flex max-h-[90vh] max-w-[92vw] flex-col items-center">
        <div className="rounded-lg bg-white p-3.5 pb-5 text-zinc-900 shadow-[0_40px_110px_rgba(0,0,0,1)] sm:p-5 sm:pb-6">
          <div className="overflow-hidden rounded-[3px] bg-zinc-950 ring-1 ring-black/15">
            {photo.mediaType === 'video' ? (
              <video
                key={photo.full}
                src={photo.full}
                poster={photo.img}
                controls
                autoPlay
                muted
                loop
                playsInline
                className="max-h-[68vh] w-auto max-w-[82vw] object-contain"
              />
            ) : (
              <img
                src={photo.full}
                alt={photo.polaroidNote || photo.title}
                className="max-h-[68vh] w-auto max-w-[82vw] object-contain"
              />
            )}
          </div>

          <div className="mt-3.5 flex flex-col items-center justify-between gap-1.5 px-2 text-center sm:flex-row sm:text-left">
            <p className="font-handwriting text-2xl font-semibold text-zinc-800 sm:text-[26px]">
              {photo.polaroidNote || photo.subtitle}
            </p>

            {displayDate ? (
              <span className="font-montserrat shrink-0 text-sm font-bold text-zinc-800">
                {displayDate}
              </span>
            ) : null}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
