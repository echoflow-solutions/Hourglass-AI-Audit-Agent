/**
 * Subtle drifting background motion that lives behind the landing page.
 * Three large blurred green orbs trace slow looping paths in different
 * directions and at different speeds. A fourth warm wash drifts more slowly.
 *
 * Pure CSS animations (no JS), opacity is intentionally low (0.18 - 0.35) so
 * it reads as ambient depth rather than a focal element. Pointer events are
 * disabled so the orbs never block interaction.
 */
export function BackgroundAnimation() {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Orb 1 — green wash, drifts top-left to bottom-right */}
      <div
        className="absolute h-[560px] w-[560px] rounded-full blur-3xl will-change-transform"
        style={{
          top: '-12%',
          left: '-18%',
          background:
            'radial-gradient(circle at center, rgba(61, 155, 127, 0.14) 0%, rgba(61, 155, 127, 0.04) 45%, transparent 72%)',
          animation: 'drift-1 32s ease-in-out infinite',
        }}
      />

      {/* Orb 2 — soft warm-green, right side */}
      <div
        className="absolute h-[460px] w-[460px] rounded-full blur-3xl will-change-transform"
        style={{
          top: '22%',
          right: '-14%',
          background:
            'radial-gradient(circle at center, rgba(61, 155, 127, 0.10) 0%, rgba(255, 244, 220, 0.05) 55%, transparent 78%)',
          animation: 'drift-2 38s ease-in-out infinite',
        }}
      />

      {/* Orb 3 — small bottom-left */}
      <div
        className="absolute h-[380px] w-[380px] rounded-full blur-3xl will-change-transform"
        style={{
          bottom: '8%',
          left: '22%',
          background:
            'radial-gradient(circle at center, rgba(61, 155, 127, 0.08) 0%, transparent 72%)',
          animation: 'drift-3 28s ease-in-out infinite',
        }}
      />

      {/* Floating dot field — barely-visible particles */}
      <div className="absolute inset-0 opacity-50">
        {DOTS.map((dot, i) => (
          <span
            key={i}
            className="absolute rounded-full bg-hourglass-green/30 blur-[1px]"
            style={{
              top: `${dot.top}%`,
              left: `${dot.left}%`,
              width: `${dot.size}px`,
              height: `${dot.size}px`,
              animation: `float-dot ${dot.dur}s ease-in-out infinite`,
              animationDelay: `${dot.delay}s`,
            }}
          />
        ))}
      </div>

      {/* Local keyframes */}
      <style>{`
        @keyframes drift-1 {
          0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
          50%      { transform: translate3d(80px, 60px, 0) scale(1.08); }
        }
        @keyframes drift-2 {
          0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
          50%      { transform: translate3d(-90px, 40px, 0) scale(1.05); }
        }
        @keyframes drift-3 {
          0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
          50%      { transform: translate3d(60px, -50px, 0) scale(1.1); }
        }
        @keyframes float-dot {
          0%, 100% { transform: translate3d(0, 0, 0); opacity: 0.35; }
          50%      { transform: translate3d(0, -14px, 0); opacity: 0.7; }
        }
        @media (prefers-reduced-motion: reduce) {
          [style*="animation"] {
            animation: none !important;
          }
        }
      `}</style>
    </div>
  );
}

// Pseudo-random dot field. Hardcoded to keep SSR deterministic and avoid
// hydration mismatches.
const DOTS: Array<{ top: number; left: number; size: number; dur: number; delay: number }> = [
  { top: 12, left: 8, size: 4, dur: 7, delay: 0 },
  { top: 24, left: 88, size: 3, dur: 9, delay: 1.2 },
  { top: 38, left: 22, size: 5, dur: 8, delay: 2.5 },
  { top: 48, left: 72, size: 3, dur: 11, delay: 0.8 },
  { top: 60, left: 14, size: 4, dur: 10, delay: 3.2 },
  { top: 72, left: 84, size: 3, dur: 8, delay: 1.6 },
  { top: 18, left: 56, size: 3, dur: 12, delay: 4.0 },
  { top: 84, left: 48, size: 4, dur: 9, delay: 0.4 },
  { top: 32, left: 38, size: 2, dur: 14, delay: 2.8 },
  { top: 66, left: 66, size: 5, dur: 7, delay: 1.8 },
  { top: 8, left: 76, size: 3, dur: 13, delay: 3.6 },
  { top: 92, left: 30, size: 4, dur: 8, delay: 0.2 },
];
