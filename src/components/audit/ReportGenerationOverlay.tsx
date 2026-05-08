'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, Hourglass, Loader2, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Full-screen overlay shown while the report pipeline runs server-side.
 *
 * The pipeline itself takes 30-60s and is server-rendered as part of the
 * navigation to /audit/[id]/report. During that time the browser would
 * normally sit on the dashboard with no feedback. This overlay:
 *   - intercepts the user's "Generate Report" click and pops up
 *     immediately so the experience feels instant
 *   - paces a 6-step progress sequence that mirrors what the pipeline is
 *     actually doing under the hood (workflows → patterns → recommendations
 *     → ROI → summary)
 *   - holds at ~95% if the server takes longer than expected, then fast-
 *     forwards to 100% the moment Next.js finishes the navigation
 *
 * The overlay is fully decorative — nothing here triggers the pipeline. The
 * pipeline runs because the parent navigates via router.push().
 */

interface Step {
  label: string;
  /** Cumulative percentage at which this step is "complete". */
  endPct: number;
}

const STEPS: Step[] = [
  { label: 'Reading interview transcripts', endPct: 14 },
  { label: 'Extracting workflows from conversations', endPct: 38 },
  { label: 'Analysing cross-team patterns', endPct: 62 },
  { label: 'Calculating ROI projections', endPct: 76 },
  { label: 'Drafting executive summary', endPct: 90 },
  { label: 'Finalising your report', endPct: 95 },
];

// Total expected duration in ms — the bar marches from 0 → 95% across this
// window. If the server responds sooner the overlay snaps to 100%; if the
// server takes longer, the bar holds at 95% (with a "still working…" hint)
// rather than running off the screen.
const EXPECTED_DURATION_MS = 50_000;

export interface ReportGenerationOverlayProps {
  /**
   * When `done` is set to true the overlay will fast-forward to 100% and
   * fade out. The parent passes `true` once navigation has completed.
   */
  done?: boolean;
}

export function ReportGenerationOverlay({ done = false }: ReportGenerationOverlayProps) {
  const startedAtRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(true);
  // Track when "done" was first observed so we can choreograph the exit.
  const doneAtRef = useRef<number | null>(null);

  // Start the animation loop on mount.
  useEffect(() => {
    startedAtRef.current = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startedAtRef.current;

      if (done) {
        if (doneAtRef.current === null) doneAtRef.current = now;
        const sinceDone = now - doneAtRef.current;
        // 600ms ramp from current → 100%, then a 300ms hold, then fade.
        const RAMP_MS = 600;
        const HOLD_MS = 300;
        const ramp = Math.min(1, sinceDone / RAMP_MS);
        const target = 100;
        setProgress((prev) => {
          if (prev >= 100) return 100;
          // Lerp from prev toward target across the ramp window
          const next = prev + (target - prev) * ramp;
          return Math.min(100, next);
        });
        if (sinceDone >= RAMP_MS + HOLD_MS) {
          setVisible(false);
          return; // stop ticking
        }
      } else {
        // Linear walk to ~95%, easing slightly as we approach the cap.
        const linear = Math.min(95, (elapsed / EXPECTED_DURATION_MS) * 95);
        setProgress((prev) => (linear > prev ? linear : prev));
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [done]);

  // Lock body scroll while the overlay is up
  useEffect(() => {
    if (!visible) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [visible]);

  if (!visible) return null;

  // Determine which step is "active" given the current progress
  const activeIndex = STEPS.findIndex((s) => progress < s.endPct);
  const currentStep = activeIndex === -1 ? STEPS.length - 1 : activeIndex;
  const isOvertime = !done && progress >= 95;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Generating report"
      className={cn(
        'fixed inset-0 z-[100] flex items-center justify-center px-4',
        'bg-hourglass-bg/85 backdrop-blur-md',
        'transition-opacity duration-500',
        done && progress >= 100 ? 'opacity-0' : 'opacity-100'
      )}
    >
      {/* Subtle background grid for visual texture matching the rest of the app */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(26,26,26,0.5) 1px, transparent 1px), linear-gradient(to bottom, rgba(26,26,26,0.5) 1px, transparent 1px)',
          backgroundSize: '96px 96px',
        }}
      />

      <div
        className={cn(
          'relative w-full max-w-[560px] rounded-card border border-hourglass-border bg-white shadow-card-hover',
          'p-8 md:p-10',
          'animate-fade-in-up'
        )}
      >
        {/* Header */}
        <div className="flex items-start gap-4">
          <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-hourglass-green-light text-hourglass-green">
            <Hourglass className="h-5 w-5" strokeWidth={2.2} />
            <span
              aria-hidden
              className="absolute inset-0 rounded-2xl ring-2 ring-hourglass-green/30 animate-pulse-soft"
            />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-eyebrow uppercase text-hourglass-green">Generating audit</p>
            <h2 className="mt-1 font-display text-[22px] font-semibold leading-tight tracking-tight text-hourglass-black">
              Analysing your team's interviews
            </h2>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-hourglass-muted">
              Claude Opus 4.7 is reading every message, mapping workflows, and
              surfacing cross-team patterns. This usually takes about a minute.
            </p>
          </div>
        </div>

        {/* Progress bar */}
        <div className="mt-7">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-[12px] uppercase tracking-[0.12em] text-hourglass-muted font-medium">
              Pipeline
            </p>
            <p className="font-mono text-[13px] tabular-nums text-hourglass-body">
              {Math.round(progress)}%
            </p>
          </div>
          <div className="mt-2 relative h-2 w-full overflow-hidden rounded-full bg-hourglass-border-soft">
            <div
              className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-hourglass-green/80 to-hourglass-green transition-[width] duration-300 ease-out"
              style={{ width: `${progress}%` }}
            />
            {/* Travelling shimmer */}
            <div
              aria-hidden
              className="absolute inset-y-0 -left-full w-1/3 bg-gradient-to-r from-transparent via-white/40 to-transparent animate-shimmer-slide"
              style={{ animation: 'shimmerSlide 2.4s ease-in-out infinite' }}
            />
          </div>
        </div>

        {/* Step list */}
        <ul className="mt-6 space-y-2.5">
          {STEPS.map((step, idx) => {
            const isComplete = progress >= step.endPct || done;
            const isActive = !isComplete && idx === currentStep;
            const isPending = !isComplete && !isActive;
            return (
              <li
                key={step.label}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2 transition-colors duration-300',
                  isActive && 'bg-hourglass-green-light/40',
                  isPending && 'opacity-50'
                )}
              >
                <span
                  className={cn(
                    'flex h-5 w-5 shrink-0 items-center justify-center rounded-full transition-all duration-300',
                    isComplete && 'bg-hourglass-green text-white',
                    isActive && 'bg-white border border-hourglass-green text-hourglass-green',
                    isPending && 'bg-white border border-hourglass-border-soft text-hourglass-muted'
                  )}
                  aria-hidden
                >
                  {isComplete ? (
                    <Check className="h-3 w-3" strokeWidth={3} />
                  ) : isActive ? (
                    <Loader2 className="h-3 w-3 animate-spin" strokeWidth={2.5} />
                  ) : (
                    <span className="h-1.5 w-1.5 rounded-full bg-current" />
                  )}
                </span>
                <span
                  className={cn(
                    'text-[13.5px] leading-snug',
                    isComplete && 'text-hourglass-body line-through decoration-hourglass-border decoration-1',
                    isActive && 'text-hourglass-black font-medium',
                    isPending && 'text-hourglass-muted'
                  )}
                >
                  {step.label}
                </span>
              </li>
            );
          })}
        </ul>

        {/* Footer hint */}
        <div className="mt-7 flex items-center gap-2 border-t border-hourglass-border-soft pt-5">
          <Sparkles className="h-3.5 w-3.5 text-hourglass-green" strokeWidth={2.2} />
          <p className="text-[12px] leading-relaxed text-hourglass-muted">
            {isOvertime
              ? 'Still working — rich interviews can take a little longer than usual.'
              : 'You can leave this tab open. The report will appear automatically when it is ready.'}
          </p>
        </div>
      </div>

      <style jsx>{`
        @keyframes shimmerSlide {
          0% {
            transform: translateX(0%);
          }
          100% {
            transform: translateX(400%);
          }
        }
      `}</style>
    </div>
  );
}
