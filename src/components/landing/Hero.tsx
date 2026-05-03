import Link from 'next/link';
import { Check } from 'lucide-react';
import { Button } from '@/components/ui/Button';

const TRUST_INDICATORS = [
  'Fully autonomous interviews',
  'Cross-team pattern detection',
  'Actionable ROI report',
];

export function Hero() {
  return (
    <section
      className="relative isolate overflow-hidden"
      style={{
        // Wrapper handles vertical centering. We just need enough top
        // padding to clear the fixed nav, and zero bottom padding (gap
        // between Hero and StatsBar is owned by the wrapper's flex gap).
        paddingTop: 'clamp(56px, 7vh, 88px)',
        paddingBottom: '0',
      }}
    >
      {/* Hero-only soft green wash, top-left, gives the section identity. */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-48 -left-48 h-[820px] w-[820px] rounded-full opacity-70 blur-3xl"
        style={{
          background:
            'radial-gradient(circle at center, rgba(61, 155, 127, 0.20) 0%, rgba(61, 155, 127, 0.05) 40%, transparent 75%)',
        }}
      />

      <div className="container-content relative">
        {/* Eyebrow */}
        <p
          className="eyebrow opacity-0 animate-fade-in-up"
          style={{ animationDelay: '40ms', animationFillMode: 'forwards' }}
        >
          Autonomous AI Audit Agent
        </p>

        {/* Display headline — sized so the full hero + stats bar fit on a laptop viewport */}
        <h1
          className="font-display font-extrabold text-balance text-hourglass-black opacity-0 animate-fade-in-up"
          style={{
            marginTop: '20px',
            maxWidth: '20ch',
            fontSize: 'clamp(44px, 7.4vw, 96px)',
            lineHeight: 0.98,
            letterSpacing: '-0.04em',
            fontWeight: 800,
            animationDelay: '160ms',
            animationFillMode: 'forwards',
          }}
        >
          Find where your team&rsquo;s time disappears.{' '}
          <span style={{ color: '#3D9B7F' }}>Automatically.</span>
        </h1>

        {/* Subtitle */}
        <p
          className="text-pretty text-hourglass-body opacity-0 animate-fade-in-up"
          style={{
            marginTop: '24px',
            maxWidth: '620px',
            fontSize: 'clamp(16px, 1.4vw, 19px)',
            lineHeight: 1.55,
            animationDelay: '300ms',
            animationFillMode: 'forwards',
          }}
        >
          An autonomous agent that interviews your team, maps every workflow,
          and delivers a prioritised automation roadmap. The same audit that
          takes consultants two weeks, done in hours.
        </p>

        {/* Buttons */}
        <div
          className="mt-7 flex flex-wrap items-center gap-3 opacity-0 animate-fade-in-up"
          style={{ animationDelay: '420ms', animationFillMode: 'forwards' }}
        >
          <Link href="/demo">
            <Button size="lg" showArrow>
              Try the Demo
            </Button>
          </Link>
          <a href="#how-it-works">
            <Button size="lg" variant="secondary">
              See how it works
            </Button>
          </a>
        </div>

        {/* Trust indicators */}
        <ul
          className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-3 opacity-0 animate-fade-in-up"
          style={{ animationDelay: '560ms', animationFillMode: 'forwards' }}
        >
          {TRUST_INDICATORS.map((label) => (
            <li
              key={label}
              className="flex items-center gap-2 text-[14px] text-hourglass-body"
            >
              <span className="flex h-[18px] w-[18px] items-center justify-center rounded-full bg-hourglass-green-light text-hourglass-green">
                <Check className="h-2.5 w-2.5" strokeWidth={3} />
              </span>
              {label}
            </li>
          ))}
        </ul>
      </div>

      {/* Distinct bottom edge — visual break between hero and rest */}
      <div
        aria-hidden
        className="absolute inset-x-0 bottom-0 h-px"
        style={{
          background:
            'linear-gradient(to right, transparent, rgba(229, 229, 229, 0.9) 20%, rgba(229, 229, 229, 0.9) 80%, transparent)',
        }}
      />
    </section>
  );
}
