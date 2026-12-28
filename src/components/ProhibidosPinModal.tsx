import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Delete, ShieldAlert, X } from 'lucide-react';
import { MovingFireIcon } from './Navbar';

import { ApiError } from '../api';

interface ProhibidosPinModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUnlock: (pin: string) => Promise<void>;
}

const TAPE_MESSAGE =
  'PROHIBIDO • SOLO DELIA & JOSE • ACCESO CLASIFICADO • ZONA ÍNTIMA • TOP SECRET • ';

export default function ProhibidosPinModal({
  isOpen,
  onClose,
  onUnlock
}: ProhibidosPinModalProps) {
  const [digits, setDigits] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState('');
  const [shakeCount, setShakeCount] = useState(0);
  const [busy, setBusy] = useState(false);
  const sent = useRef(false);
  useEffect(() => {
    if (isOpen) {
      setDigits([]);
      setErrorMsg('');
    }
  }, [isOpen]);

  const handleDigitInput = useCallback((d: string) => {
    if (busy) return;
    setErrorMsg('');
    setDigits(prev => prev.length < 6 ? [...prev, d] : prev);
  }, [busy]);

  useEffect(() => {
    if (!isOpen || digits.length !== 6 || sent.current) return;
    sent.current = true;
    setBusy(true);
    onUnlock(digits.join('')).catch(err => {
      setErrorMsg(err instanceof ApiError && err.status === 403 ? 'PIN incorrecto' :
        err instanceof ApiError ? err.message : 'Error de conexión');
      setShakeCount(c => c + 1);
    }).finally(() => {
      setDigits([]);
      sent.current = false;
      setBusy(false);
    });
  }, [digits, isOpen, onUnlock]);

  const handleBackspace = useCallback(() => {
    if (busy) return;
    setErrorMsg('');
    setDigits(prev => prev.slice(0, -1));
  }, [busy]);

  const handleClear = useCallback(() => {
    if (busy) return;
    setErrorMsg('');
    setDigits([]);
  }, [busy]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) {
        onClose();
      } else if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        handleDigitInput(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, busy, onClose, handleDigitInput, handleBackspace]);

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Acceso con PIN a Prohibidos"
      className="font-montserrat fixed inset-0 z-50 flex items-center justify-center overflow-hidden p-4 text-white"
    >
      {/* Dark blurred backdrop */}
      <div
        className="absolute inset-0 bg-black/88 backdrop-blur-lg"
        onClick={() => !busy && onClose()}
      />

      {/* ENTRANCE ANIMATION 1: Diagonal Crossing "Cintas de Prohibido" */}
      <div
        aria-hidden="true"
        className="animate-tape-left pointer-events-none absolute top-[15%] -left-[25%] z-0 w-[150%] border-y-2 border-white/80 bg-black py-2 shadow-[0_0_40px_rgba(0,0,0,0.95)]"
      >
        <div className="animate-tape-marquee flex w-[200%] whitespace-nowrap text-[11px] font-extrabold tracking-[0.28em] text-white/90 uppercase">
          <span>{TAPE_MESSAGE.repeat(6)}</span>
          <span>{TAPE_MESSAGE.repeat(6)}</span>
        </div>
      </div>

      <div
        aria-hidden="true"
        className="animate-tape-right pointer-events-none absolute -right-[25%] bottom-[14%] z-0 w-[150%] border-y-2 border-rose-500/75 bg-black py-2 shadow-[0_0_40px_rgba(0,0,0,0.95)]"
      >
        <div className="animate-tape-marquee flex w-[200%] whitespace-nowrap text-[11px] font-extrabold tracking-[0.28em] text-rose-200/95 uppercase">
          <span>{TAPE_MESSAGE.repeat(6)}</span>
          <span>{TAPE_MESSAGE.repeat(6)}</span>
        </div>
      </div>

      {/* PURE BLACK CONTAINER WITH WHITE MONTSERRAT LETTERS */}
      <div className="animate-modal-dark relative z-10 max-h-[94dvh] w-full max-w-[410px] overflow-y-auto rounded-3xl border border-white/25 bg-black px-6 py-7 text-white shadow-[0_35px_100px_rgba(0,0,0,1),0_0_50px_rgba(255,255,255,0.06)] sm:px-8 sm:py-8">
        {/* Close button */}
        <button
          type="button"
          onClick={() => !busy && onClose()}
          aria-label="Cerrar modal"
          className="absolute top-4 right-4 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-white/80 transition hover:border-white/40 hover:bg-white/15 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        {/* ENTRANCE ANIMATION 2: Mysterious Peeking Animated Eyes in the Dark */}
        <div className="mb-4 flex flex-col items-center">
          <div
            aria-hidden="true"
            className="mb-3 flex items-center justify-center gap-5 rounded-full border border-white/15 bg-zinc-950 px-6 py-3 shadow-[inset_0_0_20px_rgba(255,255,255,0.05)]"
          >
            {[0, 1].map(eyeIdx => (
              <div
                key={eyeIdx}
                className="animate-eyelid-open relative flex h-7 w-12 items-center justify-center overflow-hidden rounded-[100%] border border-white/80 bg-white shadow-[0_0_16px_rgba(255,255,255,0.3)]"
              >
                <div className="animate-pupil-scan relative flex h-4.5 w-4.5 items-center justify-center rounded-full bg-black">
                  <span className="absolute top-0.5 right-1 h-1.5 w-1.5 rounded-full bg-white" />
                </div>
              </div>
            ))}
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/[0.06] px-3 py-1 text-[10px] font-bold tracking-[0.24em] text-white uppercase">
            <MovingFireIcon className="h-3.5 w-3.5" />
            <span>Zona Prohibida</span>
          </div>

          <h2 className="mt-3 text-center text-xl font-extrabold tracking-[0.14em] text-white uppercase sm:text-2xl">
            Acceso Restringido
          </h2>
          <p className="mt-1.5 text-center text-xs font-normal leading-relaxed text-white/75">
            Ingresa el PIN secreto de 6 dígitos para desbloquear esta colección privada.
          </p>
        </div>

        {/* 6-Digit PIN Display Boxes */}
        <div
          key={shakeCount}
          className={`my-5 flex items-center justify-center gap-2 ${
            shakeCount > 0 && errorMsg ? 'animate-pin-shake' : ''
          }`}
        >
          {[0, 1, 2, 3, 4, 5].map(idx => {
            const filled = idx < digits.length;
            return (
              <div
                key={idx}
                className={`flex h-12 w-10 items-center justify-center rounded-2xl border-2 text-xl font-extrabold transition-all duration-200 ${
                  busy
                    ? 'border-emerald-400 bg-emerald-500/15 text-white shadow-[0_0_20px_rgba(52,211,153,0.35)]'
                    : filled
                      ? 'border-white bg-white/12 text-white shadow-[0_0_18px_rgba(255,255,255,0.2)]'
                      : 'border-white/25 bg-zinc-950 text-white/30'
                }`}
              >
                {filled ? '●' : ''}
              </div>
            );
          })}
        </div>

        {/* Status / Error Message */}
        <div aria-live="polite" className="mb-4 min-h-[20px] text-center">
          {busy ? (
            <p className="text-xs font-bold tracking-[0.18em] text-emerald-300 uppercase">
              Verificando…
            </p>
          ) : errorMsg ? (
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.12em] text-rose-400 uppercase">
              <ShieldAlert className="h-3.5 w-3.5" />
              {errorMsg}
            </p>
          ) : (
            <p className="text-[11px] font-medium tracking-[0.15em] text-white/50 uppercase">
              Usa tu teclado o el panel numérico
            </p>
          )}
        </div>

        {/* Minimal Pure-Black & White Montserrat Numeric Keypad */}
        <div className="grid grid-cols-3 gap-2.5">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(num => (
            <button
              key={num}
              type="button"
              onClick={() => handleDigitInput(num)}
              className="flex h-12 cursor-pointer items-center justify-center rounded-xl border border-white/18 bg-zinc-950 text-base font-bold text-white transition hover:border-white/60 hover:bg-white hover:text-black active:scale-95"
            >
              {num}
            </button>
          ))}

          <button
            type="button"
            onClick={handleClear}
            className="flex h-12 cursor-pointer items-center justify-center rounded-xl border border-white/15 bg-zinc-950 text-[10px] font-bold tracking-widest text-white/75 uppercase transition hover:border-white/45 hover:bg-white/10 hover:text-white active:scale-95"
          >
            Borrar
          </button>

          <button
            type="button"
            onClick={() => handleDigitInput('0')}
            className="flex h-12 cursor-pointer items-center justify-center rounded-xl border border-white/18 bg-zinc-950 text-base font-bold text-white transition hover:border-white/60 hover:bg-white hover:text-black active:scale-95"
          >
            0
          </button>

          <button
            type="button"
            onClick={handleBackspace}
            aria-label="Borrar último dígito"
            className="flex h-12 cursor-pointer items-center justify-center rounded-xl border border-white/15 bg-zinc-950 text-white/80 transition hover:border-white/45 hover:bg-white/10 hover:text-white active:scale-95"
          >
            <Delete className="h-4.5 w-4.5" />
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
