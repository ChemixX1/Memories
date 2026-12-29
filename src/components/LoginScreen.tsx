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
    <div className="login-screen animate-page-reveal font-montserrat relative flex min-h-dvh w-full flex-col items-stretch justify-end overflow-hidden tracking-normal md:flex-row">
      {/* Very subtle edge vignette only so people in the center remain vivid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(0,0,0,0.05)_0%,rgba(0,0,0,0.38)_100%)]"
      />

      <div className="relative z-10 mt-auto flex w-full flex-col md:contents">
      <div className="pointer-events-none flex translate-x-2 justify-center px-4 pb-3 md:absolute md:inset-x-0 md:right-[428px] md:bottom-[13%] md:z-[6] md:translate-x-8 md:pb-0 md:pl-[11%]">
        <p className="login-love-name text-center text-[40px] leading-none sm:text-[46px] md:text-[58px]">
          {import.meta.env.VITE_LOGIN_CAPTION}
        </p>
      </div>

      {/* Right login panel: wider, with a solid readable background */}
      <div
        key={shakeKey}
        className={`font-montserrat relative z-10 flex w-full flex-col justify-center bg-black/72 px-6 py-8 tracking-normal text-white shadow-[0_-18px_50px_rgba(0,0,0,0.45)] backdrop-blur-md max-md:rounded-t-3xl md:mt-0 md:min-h-dvh md:w-[428px] md:rounded-none md:px-8 md:py-16 md:shadow-[-28px_0_70px_rgba(0,0,0,0.55)] ${
          shakeKey > 0 && error ? 'animate-pin-shake' : ''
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
        <p className="font-montserrat mx-auto mb-8 max-w-[356px] text-center text-xs leading-relaxed font-medium text-pretty tracking-normal text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)] sm:text-[13px]">
          Este es nuestro espacio privado para guardar cada recuerdo y revivir cada momento bonito que compartimos juntos
        </p>

        {/* Form */}
        <form onSubmit={handleSubmit} autoComplete="off" className="font-montserrat space-y-5 tracking-normal">
          <div>
            <label
              htmlFor="login-user"
              className="font-montserrat mb-1.5 block text-xs font-semibold tracking-normal text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]"
            >
              Usuario
            </label>
            <div className="login-zoom group relative flex h-14 items-center rounded-2xl bg-black/34 hover:bg-black/42 focus-within:bg-black/50 focus-within:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.22),0_10px_28px_rgba(0,0,0,0.34)]">
              <CircleUserRound className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-white/80 transition-colors duration-250 group-hover:text-white/95 group-focus-within:text-white" />
              <input
                id="login-user"
                type="text"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                aria-autocomplete="none"
                value={username}
                onChange={e => {
                  setUsername(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Usuario"
                required
                className="login-input font-montserrat h-full w-full rounded-2xl border-0 bg-transparent py-4 pr-4 pl-12 text-sm font-medium tracking-normal text-white placeholder-white/70 outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="login-pass"
              className="font-montserrat mb-1.5 block text-xs font-semibold tracking-normal text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]"
            >
              Contraseña
            </label>
            <div className="login-zoom group relative flex h-14 items-center rounded-2xl bg-black/34 hover:bg-black/42 focus-within:bg-black/50 focus-within:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.22),0_10px_28px_rgba(0,0,0,0.34)]">
              <KeyRound className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-white/80 transition-colors duration-250 group-hover:text-white/95 group-focus-within:text-white" />
              <input
                id="login-pass"
                type={showPassword ? 'text' : 'password'}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                aria-autocomplete="none"
                value={password}
                onChange={e => {
                  setPassword(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Contraseña"
                required
                className="login-input font-montserrat h-full w-full rounded-2xl border-0 bg-transparent py-4 pr-12 pl-12 text-sm font-medium tracking-normal text-white placeholder-white/70 outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword(v => !v)}
                aria-label={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                className="absolute top-1/2 right-3 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-white/80 transition hover:bg-black/30 hover:text-white"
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
            className="login-zoom login-zoom-button font-montserrat mx-auto mt-3 flex h-14 w-full max-w-[252px] cursor-pointer items-center justify-center rounded-2xl bg-white px-6 py-4 text-sm font-bold tracking-normal text-black shadow-[0_8px_22px_rgba(0,0,0,0.32)] hover:bg-white/96 hover:shadow-[0_12px_28px_rgba(0,0,0,0.42)] disabled:cursor-not-allowed disabled:opacity-75"
          >
            {sending ? 'Entrando…' : 'Iniciar Sesión'}
          </button>
        </form>
      </div>
      </div>
    </div>
  );
}
