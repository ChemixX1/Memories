import { useState, type FormEvent } from 'react';
import { CircleUserRound, Eye, EyeOff, KeyRound } from 'lucide-react';
import { ApiError, request } from '../api';

interface LoginScreenProps {
  onAuthenticated: () => void;
}

export default function LoginScreen({ onAuthenticated }: LoginScreenProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [shakeKey, setShakeKey] = useState(0);

  const [sending, setSending] = useState(false);
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (sending) return;
    setSending(true);
    try {
      await request('login', { username, password });
      onAuthenticated();
    } catch (err) {
      setError(err instanceof ApiError && err.status === 401
        ? 'Usuario o contraseña incorrectos. Inténtalo de nuevo.'
        : err instanceof ApiError ? err.message : 'No se pudo conectar. Inténtalo de nuevo.');
      setShakeKey(k => k + 1);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="font-montserrat relative flex min-h-dvh w-full flex-col items-stretch justify-end overflow-hidden bg-black tracking-normal md:flex-row">
      <picture>
        <source media="(max-width: 767px)" sizes="max(100vw, 75vh)" srcSet="/portada/mobile-640.webp 640w, /portada/mobile.webp 960w" />
        <img src="/portada/fondo.webp" alt="" fetchPriority="high" decoding="async"
          srcSet="/portada/fondo-1152.webp 1152w, /portada/fondo.webp 1536w" sizes="max(100vw, 150vh)"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[center_28%] md:object-center" />
      </picture>

      {/* Very subtle edge vignette only so people in the center remain vivid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(0,0,0,0.05)_0%,rgba(0,0,0,0.38)_100%)]"
      />

      <div className="relative z-10 mt-auto flex w-full flex-col md:contents">
      <div className="pointer-events-none flex translate-x-2 justify-center px-4 pb-3 md:absolute md:inset-x-0 md:right-[428px] md:bottom-[13%] md:z-[6] md:translate-x-8 md:pb-0 md:pl-[11%]">
        <p className="login-love-name text-center text-[40px] leading-none sm:text-[46px] md:text-[58px]">
          Juntos siempre
        </p>
      </div>

      {/* Right login panel: wider, with a solid readable background */}
      <div
        key={shakeKey}
        className={`font-montserrat relative z-10 flex w-full flex-col justify-center bg-black/72 px-6 py-8 tracking-normal text-white shadow-[0_-18px_50px_rgba(0,0,0,0.45)] backdrop-blur-md max-md:rounded-t-3xl md:mt-0 md:min-h-dvh md:w-[428px] md:rounded-none md:px-8 md:py-16 md:shadow-[-28px_0_70px_rgba(0,0,0,0.55)] ${
          shakeKey > 0 && error ? 'animate-pin-shake' : 'animate-modal-dark'
        }`}
      >
        {/* Logo inside container */}
        <div className="relative mx-auto mb-5 flex flex-col items-center">
          <img
            src="/portada/logo.webp" width={480} height={320} decoding="async"
            alt="Delia & Jose"
            className="relative h-40 w-auto object-contain drop-shadow-[0_2px_14px_rgba(0,0,0,0.85)] sm:h-44 md:h-48"
          />
        </div>

        {/* Welcome Text below logo — pure Montserrat, zero extra letter-spacing */}
        <p className="font-montserrat mx-auto mb-8 max-w-[340px] text-center text-xs leading-relaxed font-medium tracking-normal text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)] sm:text-[13px]">
          Aquí viven nuestros recuerdos, cada momento que elegimos guardar juntos. Un pedacito de nosotros, para siempre.
        </p>

        {/* Form */}
        <form onSubmit={handleSubmit} className="font-montserrat space-y-5 tracking-normal">
          <div>
            <label
              htmlFor="login-user"
              className="font-montserrat mb-1 block text-xs font-semibold tracking-normal text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]"
            >
              Usuario
            </label>
            <div className="login-zoom relative">
              <CircleUserRound className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-white/90" />
              <input
                id="login-user"
                type="text"
                autoComplete="username"
                value={username}
                onChange={e => {
                  setUsername(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Usuario"
                required
                className="font-montserrat h-14 w-full rounded-2xl border-0 bg-black/34 py-4 pr-4 pl-12 text-sm font-medium tracking-normal text-white placeholder-white/75 outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="login-pass"
              className="font-montserrat mb-1 block text-xs font-semibold tracking-normal text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]"
            >
              Contraseña
            </label>
            <div className="login-zoom relative">
              <KeyRound className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-white/90" />
              <input
                id="login-pass"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={e => {
                  setPassword(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Contraseña"
                required
                className="font-montserrat h-14 w-full rounded-2xl border-0 bg-black/34 py-4 pr-12 pl-12 text-sm font-medium tracking-normal text-white placeholder-white/75 outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword(v => !v)}
                aria-label={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                className="absolute top-1/2 right-3 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-white/85 transition hover:bg-black/30 hover:text-white"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {error ? (
            <div
              role="alert"
              className="font-montserrat rounded-xl bg-black/60 px-3.5 py-2 text-center text-xs font-semibold tracking-normal text-rose-200"
            >
              {error}
            </div>
          ) : null}

          <button
            type="submit" disabled={sending}
            className="login-zoom font-montserrat mt-3 flex h-14 w-full cursor-pointer items-center justify-center rounded-2xl bg-white py-4 text-sm font-bold tracking-normal text-black"
          >
            {sending ? 'Entrando…' : 'Iniciar Sesión'}
          </button>
        </form>
      </div>
      </div>
    </div>
  );
}
