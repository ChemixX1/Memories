import { useMemo, type CSSProperties } from 'react';

export default function AmbientBackground() {
  const particles = useMemo(
    () =>
      Array.from({ length: 8 }, (_, i) => ({
        id: i,
        left: `${(i * 19 + 7) % 96}%`,
        top: `${(i * 29 + 13) % 92}%`,
        size: 1.5 + (i % 3),
        duration: 14 + (i % 5) * 2.4,
        delay: -(i * 1.7),
        dx: `${((i % 5) - 2) * 10}px`
      })),
    []
  );

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden bg-black"
    >
      <div className="animate-grid-rise absolute inset-0 opacity-35" />

      <div className="absolute inset-0 bg-[radial-gradient(520px_circle_at_50%_42%,rgba(255,255,255,0.045),transparent_70%)]" />

      {particles.map(p => (
        <span
          key={p.id}
          className="absolute rounded-full bg-white/25"
          style={
            {
              left: p.left,
              top: p.top,
              width: `${p.size}px`,
              height: `${p.size}px`,
              '--dx': p.dx,
              animation: `floatParticle ${p.duration}s linear ${p.delay}s infinite`
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
