import { useEffect, useId, useRef, useState } from 'react';
import { Lock, LogOut } from 'lucide-react';
import { NAV_CATEGORIES, type AlbumSection } from '../data/photos';
import './Navbar.css';

interface NavbarProps {
  selectedCategory: AlbumSection;
  isProhibidosUnlocked: boolean;
  onSelectCategory: (cat: AlbumSection) => void;
  onLogout: () => void;
}

export function MovingFireIcon({ className = 'h-4.5 w-4.5' }: { className?: string }) {
  const gradient = useId();
  return (
    <span className={`relative inline-flex items-center justify-center ${className}`} aria-hidden="true">
      <span className="animate-ember-1 pointer-events-none absolute -top-1 left-1/3 h-1 w-1 rounded-full bg-amber-300 shadow-[0_0_6px_#fbbf24]" />
      <span className="animate-ember-2 pointer-events-none absolute -top-0.5 right-1/4 h-1 w-1 rounded-full bg-orange-400 shadow-[0_0_6px_#fb923c]" />

      <span className="animate-flame-outer inline-flex h-full w-full items-center justify-center">
        <svg viewBox="0 0 24 24" fill="none" className="h-full w-full drop-shadow-[0_0_8px_rgba(249,115,22,0.75)]">
          <path
            d="M12.5 2.2C12.1 5.4 9.7 7.3 8.1 9.4C6.3 11.7 5.5 13.8 5.5 15.8C5.5 19.5 8.4 22 12 22C15.8 22 18.5 19.2 18.5 15.5C18.5 12.1 16.5 9.6 15.2 7.8C14.7 9.3 13.8 10.1 13.1 10.4C14.1 7.6 13.9 4.5 12.5 2.2Z"
            fill={`url(#${gradient})`}
          />
          <defs>
            <linearGradient id={gradient} x1="12" y1="2" x2="12" y2="22" gradientUnits="userSpaceOnUse">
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

function CategoryIcon({ item }: { item: typeof NAV_CATEGORIES[number] }) {
  return item.isProhibidos ? <MovingFireIcon className="size-5" /> : (
    <span aria-hidden="true" className="text-xl leading-none transition-transform duration-300 group-hover:scale-115 lg:text-base">
      {item.emoji}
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
  const toggleRef = useRef<HTMLButtonElement>(null);
  const logoutRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const desktop = window.matchMedia('(min-width: 64rem)');
    const close = () => setMobileMenuOpen(false);
    desktop.addEventListener('change', close);
    toggleRef.current?.focus({ preventScroll: true });
    return () => desktop.removeEventListener('change', close);
  }, [mobileMenuOpen]);

  const handleNavClick = (cat: AlbumSection) => {
    if (mobileMenuOpen) {
      toggleRef.current?.focus({ preventScroll: true });
      setMobileMenuOpen(false);
    }
    onSelectCategory(cat);
  };

  return (
    <header className="album-header relative w-full">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-md" aria-hidden="true" />
      <div
        className="relative mx-auto flex max-w-[1520px] items-center justify-between gap-2 px-3 py-2 min-[401px]:px-5 sm:py-2.5 max-lg:w-screen lg:px-4 min-[69rem]:px-8"
        role={mobileMenuOpen ? 'dialog' : undefined}
        aria-modal={mobileMenuOpen || undefined}
        aria-label={mobileMenuOpen ? 'Menú de navegación' : undefined}
        onKeyDown={event => {
          if (!mobileMenuOpen) return;
          if (event.key === 'Escape') {
            setMobileMenuOpen(false);
            toggleRef.current?.focus({ preventScroll: true });
          }
          if (event.key !== 'Tab') return;
          if (event.shiftKey && event.target === toggleRef.current) {
            event.preventDefault();
            logoutRef.current?.focus();
          } else if (!event.shiftKey && event.target === logoutRef.current) {
            event.preventDefault();
            toggleRef.current?.focus();
          }
        }}
      >
        <img
          src="/portada/logo.webp"
          alt="Delia & Jose Logo"
          width={480}
          height={320}
          className="relative z-10 h-20 w-auto shrink-0 object-contain drop-shadow-[0_2px_12px_rgba(255,255,255,0.28)] sm:h-24 min-[69rem]:ml-6 min-[69rem]:h-28 xl:ml-12 xl:h-32"
        />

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
                className={`group relative flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 xl:px-3.5 py-2 font-montserrat text-xs font-semibold tracking-[0.08em] uppercase transition-all xl:text-[13px] ${
                  isActive
                    ? item.isProhibidos
                      ? 'bg-red-600 font-bold text-white shadow-[0_0_22px_rgba(220,38,38,0.45)]'
                      : 'bg-white font-bold text-black shadow-[0_0_20px_rgba(255,255,255,0.2)]'
                    : item.isProhibidos
                      ? 'text-zinc-300 hover:bg-red-600/20 hover:text-red-400'
                      : 'text-zinc-300 hover:bg-white/15 hover:text-white'
                }`}
              >
                <CategoryIcon item={item} />
                <span>{item.label}</span>

                {item.isProhibidos && !isProhibidosUnlocked ? (
                  <Lock
                    className={`h-3 w-3 transition-colors ${
                      isActive ? 'text-white' : 'text-zinc-400 group-hover:text-red-400'
                    }`}
                  />
                ) : null}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={onLogout}
          title="Cerrar sesión"
          aria-label="Cerrar sesión"
          className="hidden h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/[0.06] text-zinc-300 transition hover:bg-white/15 hover:text-white lg:inline-flex"
        >
          <LogOut className="h-4 w-4" />
        </button>

        <button
          ref={toggleRef}
          type="button"
          onClick={() => setMobileMenuOpen(open => !open)}
          aria-label={mobileMenuOpen ? 'Cerrar menú' : 'Abrir menú de navegación'}
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-nav"
          className="menu-toggle relative z-10 flex size-14 shrink-0 cursor-pointer items-center justify-center text-white/80 lg:hidden"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M2 4h20v2H2zM2 11h16v2H2zM2 18h20v2H2z" />
          </svg>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12Z" />
          </svg>
        </button>

        <nav
          id="mobile-nav"
          aria-label="Secciones de recuerdos"
          inert={!mobileMenuOpen}
          className="mobile-nav font-montserrat fixed inset-0 flex flex-col items-center overflow-y-auto overscroll-contain lg:hidden"
        >
          <div className="my-auto w-full">
            {NAV_CATEGORIES.map((item, index) => (
              <button
                key={item.id}
                type="button"
                aria-current={selectedCategory === item.id ? 'page' : undefined}
                onClick={() => handleNavClick(item.id)}
                className="mobile-nav-link group"
                style={{ transitionDelay: `${300 + index * 50}ms` }}
              >
                <CategoryIcon item={item} />
                <span>{item.label}</span>
                {item.isProhibidos && !isProhibidosUnlocked && (
                  <Lock className="size-4" aria-hidden="true" />
                )}
              </button>
            ))}
          </div>
          <button
            ref={logoutRef}
            type="button"
            onClick={onLogout}
            aria-label="Cerrar sesión"
            title="Cerrar sesión"
            className="mobile-logout grid size-12 shrink-0 cursor-pointer place-items-center rounded-full bg-white/[0.06] text-zinc-300 transition-colors hover:bg-white/15 hover:text-white"
          >
            <LogOut className="size-5" aria-hidden="true" />
          </button>
        </nav>
      </div>
    </header>
  );
}
