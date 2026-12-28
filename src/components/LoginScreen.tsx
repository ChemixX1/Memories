import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, Lock, User } from 'lucide-react';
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
    <div className="font-montserrat relative flex min-h-dvh w-full items-stretch justify-end overflow-hidden bg-black tracking-normal">
      <picture>
        <source media="(max-width: 767px)" srcSet="/api/file?zone=portada&name=mobile.webp" />
        <img src="/api/file?zone=portada&name=fondo.webp" alt=""
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[center_28%] md:object-center" />
      </picture>

      {/* Very subtle edge vignette only so people in the center remain vivid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(0,0,0,0.05)_0%,rgba(0,0,0,0.38)_100%)]"
      />

      <div className="pointer-events-none absolute inset-x-0 bottom-[7%] z-[6] flex justify-center px-4 md:right-[428px] md:bottom-[5.8%] md:pl-[7%]">
        <p className="login-love-name text-center text-[30px] leading-none sm:text-[34px] md:text-[42px]">
          Juntos siempre
        </p>
      </div>

      {/* Right login panel: wider, with a solid readable background */}
      <div
        key={shakeKey}
        className={`font-montserrat relative z-10 flex w-[min(92vw,372px)] flex-col justify-center self-center bg-black/68 px-6 py-10 tracking-normal text-white shadow-[-28px_0_70px_rgba(0,0,0,0.55)] backdrop-blur-md max-md:mr-3 max-md:rounded-3xl sm:min-h-dvh sm:w-[400px] sm:self-stretch sm:rounded-none sm:px-8 sm:py-16 md:w-[428px] ${
          shakeKey > 0 && error ? 'animate-pin-shake' : 'animate-modal-dark'
        }`}
      >
        {/* Logo inside container */}
        <div className="relative mx-auto mb-5 flex flex-col items-center">
          <img
            src="/api/file?zone=portada&name=logo.webp"
            alt="Delia & Jose"
            className="relative h-28 w-auto object-contain drop-shadow-[0_2px_14px_rgba(0,0,0,0.85)] sm:h-32"
          />
        </div>

        {/* Welcome Text below logo — pure Montserrat, zero extra letter-spacing */}
        <p className="font-montserrat mx-auto mb-8 max-w-[340px] text-center text-xs leading-relaxed font-medium tracking-normal text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)] sm:text-[13px]">
          Este es nuestro espacio privado donde están todos nuestros recuerdos, inicia sesión con
          tu usuario y contraseña.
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
            <div className="relative">
              <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-white/85 drop-shadow" />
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
                className="font-montserrat w-full rounded-xl border border-white/25 bg-black/28 py-2.5 pr-4 pl-10 text-sm font-medium tracking-normal text-white placeholder-white/75 outline-none transition focus:border-white/70 focus:bg-black/42"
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
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-white/85 drop-shadow" />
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
                className="font-montserrat w-full rounded-xl border border-white/25 bg-black/28 py-2.5 pr-11 pl-10 text-sm font-medium tracking-normal text-white placeholder-white/75 outline-none transition focus:border-white/70 focus:bg-black/42"
              />
              <button
                type="button"
                onClick={() => setShowPassword(v => !v)}
                aria-label={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                className="absolute top-1/2 right-2.5 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-white/85 transition hover:bg-black/30 hover:text-white"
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
            className="font-montserrat mt-3 flex w-full cursor-pointer items-center justify-center rounded-xl bg-white/92 py-3.5 text-sm font-bold tracking-normal text-black shadow-[0_8px_28px_rgba(0,0,0,0.45)] transition hover:bg-white active:scale-[0.99]"
          >
            {sending ? 'Entrando…' : 'Iniciar Sesión'}
          </button>
        </form>
      </div>
    </div>
  );
}
