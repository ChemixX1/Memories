import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Lock, LogOut, X } from 'lucide-react';
const logoImg = '/portada/logo.webp';
import { NAV_CATEGORIES, type AlbumSection } from '../data/photos';

interface NavbarProps {
  selectedCategory: AlbumSection;
  isProhibidosUnlocked: boolean;
  onSelectCategory: (cat: AlbumSection) => void;
  onLogout: () => void;
}

export function MovingFireIcon({ className = 'h-4.5 w-4.5' }: { className?: string }) {
  return (
    <span className={`relative inline-flex items-center justify-center ${className}`} aria-hidden="true">
      <span className="animate-ember-1 pointer-events-none absolute -top-1 left-1/3 h-1 w-1 rounded-full bg-amber-300 shadow-[0_0_6px_#fbbf24]" />
      <span className="animate-ember-2 pointer-events-none absolute -top-0.5 right-1/4 h-1 w-1 rounded-full bg-orange-400 shadow-[0_0_6px_#fb923c]" />

      <span className="animate-flame-outer inline-flex h-full w-full items-center justify-center">
        <svg viewBox="0 0 24 24" fill="none" className="h-full w-full drop-shadow-[0_0_8px_rgba(249,115,22,0.75)]">
          <path
            d="M12.5 2.2C12.1 5.4 9.7 7.3 8.1 9.4C6.3 11.7 5.5 13.8 5.5 15.8C5.5 19.5 8.4 22 12 22C15.8 22 18.5 19.2 18.5 15.5C18.5 12.1 16.5 9.6 15.2 7.8C14.7 9.3 13.8 10.1 13.1 10.4C14.1 7.6 13.9 4.5 12.5 2.2Z"
            fill="url(#outerFlameGrad)"
          />
          <defs>
            <linearGradient id="outerFlameGrad" x1="12" y1="2" x2="12" y2="22" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#fde047" />
              <stop offset="45%" stopColor="#f97316" />
              <stop offset="100%" stopColor="#dc2626" />
            </linearGradient>
          </defs>
        </svg>
      </span>

      <span className="animate-flame-inner pointer-events-none absolute inset-0 flex items-center justify-center">
        <svg viewBox="0 0 24 24" fill="none" className="h-full w-full">
          <path
            d="M12.1 10.2C11.4 11.8 9.6 13.1 9.6 15.6C9.6 17.6 10.8 19.2 12.3 19.2C13.9 19.2 15 17.7 15 15.8C15 13.7 13.4 12.1 12.1 10.2Z"
            fill="#fef08a"
          />
        </svg>
      </span>
    </span>
  );
}

export default function Navbar({
  selectedCategory,
  isProhibidosUnlocked,
  onSelectCategory,
  onLogout
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileMenuOpen]);

  const handleNavClick = (cat: AlbumSection) => {
    setMobileMenuOpen(false);
    onSelectCategory(cat);
  };

  return (
    <>
      {/* Navbar WITHOUT any white bottom border line */}
      <header className="relative z-40 w-full bg-black/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1520px] items-center justify-between px-4 py-2 sm:px-8 sm:py-2.5">
          {/* LEFT SIDE: Desktop large Logo on left; Mobile 3-line menu trigger on left */}
          <div className="flex items-center">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir menú de navegación"
              aria-expanded={mobileMenuOpen}
              className="flex h-11 w-11 cursor-pointer flex-col items-center justify-center gap-[5px] rounded-xl bg-white/[0.08] text-white transition hover:bg-white/15 active:scale-95 lg:hidden"
            >
              <span className="block h-[2px] w-5 rounded-full bg-white" />
              <span className="block h-[2px] w-5 rounded-full bg-white" />
              <span className="block h-[2px] w-5 rounded-full bg-white" />
            </button>

            {/* Significantly enlarged Desktop Logo on the LEFT */}
            <div className="relative hidden items-center lg:flex">
              <img
                src={logoImg}
                alt="Delia & Jose Logo"
                className="relative h-24 w-auto object-contain drop-shadow-[0_2px_14px_rgba(255,255,255,0.28)] lg:h-28 xl:h-32"
              />
            </div>
          </div>

          {/* CENTER (DESKTOP): Navigation Options WITHOUT white underline */}
          <nav
            aria-label="Secciones de recuerdos"
            className="hidden items-center gap-1 lg:flex xl:gap-4"
          >
            {NAV_CATEGORIES.map(item => {
              const isActive = selectedCategory === item.id;
              return (
                <button
                  key={item.id}
                  aria-current={isActive ? 'page' : undefined}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`group relative flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-2 xl:px-3.5 py-2 font-montserrat text-xs font-semibold tracking-[0.08em] uppercase transition-all xl:text-[13px] ${
                    isActive
                      ? 'bg-white/[0.09] font-bold text-white shadow-[0_0_20px_rgba(255,255,255,0.12)]'
                      : item.isProhibidos
                        ? 'text-zinc-300 hover:text-orange-200'
                        : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {item.isProhibidos ? (
                    <MovingFireIcon className="h-5 w-5" />
                  ) : (
                    <span className="text-base leading-none transition-transform duration-300 group-hover:scale-115">
                      {item.emoji}
                    </span>
                  )}

                  <span>{item.label}</span>

                  {item.isProhibidos && !isProhibidosUnlocked ? (
                    <Lock className="h-3 w-3 text-zinc-400 opacity-80" />
                  ) : null}
                </button>
              );
            })}
          </nav>

          {/* RIGHT SIDE: Significantly enlarged Mobile Logo on right; Desktop Logout */}
          <div className="flex items-center gap-2.5">
            <div className="relative flex items-center lg:hidden">
              <img
                src={logoImg}
                alt="Delia & Jose Logo"
                className="relative h-20 w-auto object-contain drop-shadow-[0_2px_12px_rgba(255,255,255,0.28)] sm:h-24"
              />
            </div>

            <button
              type="button"
              onClick={onLogout}
              title="Cerrar sesión"
              aria-label="Cerrar sesión"
              className="hidden h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white/[0.06] text-zinc-300 transition hover:bg-white/15 hover:text-white lg:inline-flex"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* MOBILE FULL-HEIGHT BLURRED DROPDOWN MENU */}
      {mobileMenuOpen && typeof document !== 'undefined'
        ? createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Menú de navegación"
              className="fixed inset-0 z-50 flex h-dvh w-screen flex-col justify-between overflow-y-auto bg-black/78 px-6 py-5 text-white backdrop-blur-2xl"
            >
              <div className="flex items-center justify-between pb-3">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Cerrar menú"
                  className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl bg-white/10 text-white transition hover:bg-white/20"
                >
                  <X className="h-5 w-5" />
                </button>

                <img
                  src={logoImg}
                  alt="Delia & Jose"
                  className="h-20 w-auto object-contain drop-shadow-[0_2px_12px_rgba(255,255,255,0.28)]"
                />
              </div>

              <nav className="my-auto flex flex-col gap-3 py-6">
                <p className="mb-2 font-montserrat text-[11px] font-semibold tracking-[0.2em] text-zinc-400 uppercase">
                  Nuestros Recuerdos
                </p>

                {NAV_CATEGORIES.map(item => {
                  const isActive = selectedCategory === item.id;
                  return (
                    <button
                      key={item.id}
                  aria-current={isActive ? 'page' : undefined}
                      type="button"
                      onClick={() => handleNavClick(item.id)}
                      className={`flex w-full cursor-pointer items-center justify-between rounded-2xl px-5 py-4 text-left font-montserrat text-base font-bold tracking-wider uppercase transition ${
                        isActive
                          ? 'bg-white text-black shadow-[0_10px_30px_rgba(255,255,255,0.18)]'
                          : item.isProhibidos
                            ? 'bg-orange-950/35 text-white hover:bg-orange-950/55'
                            : 'bg-white/[0.07] text-white hover:bg-white/14'
                      }`}
                    >
                      <span className="flex items-center gap-3.5">
                        {item.isProhibidos ? (
                          <MovingFireIcon className="h-6 w-6" />
                        ) : (
                          <span className="text-2xl leading-none">{item.emoji}</span>
                        )}
                        <span>{item.label}</span>
                      </span>

                      {item.isProhibidos && !isProhibidosUnlocked ? (
                        <Lock className={`h-4 w-4 ${isActive ? 'text-black' : 'text-orange-300'}`} />
                      ) : null}
                    </button>
                  );
                })}
              </nav>

              <div className="flex flex-col gap-2.5 pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onLogout();
                  }}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-white/[0.08] py-3 font-montserrat text-xs font-semibold text-zinc-200 transition hover:bg-white/15 hover:text-white"
                >
                  <LogOut className="h-4 w-4" />
                  Cerrar Sesión
                </button>
              </div>
            </div>,
            document.body
          )
        : null}
    </>
  );
}
