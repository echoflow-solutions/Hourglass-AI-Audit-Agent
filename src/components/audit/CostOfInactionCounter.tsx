'use client';

import { useEffect, useMemo, useState } from 'react';
import { Clock3, Flame } from 'lucide-react';
import { Card, CardBody } from '@/components/ui/Card';
import { cn, formatCurrency } from '@/lib/utils';
import type { Workflow } from '@/types';

export interface CostOfInactionCounterProps {
  workflows: Workflow[];
  className?: string;
}

/**
 * Returns the start of the current ISO work week (Monday 00:00 local time).
 */
function startOfWorkWeek(now: Date): Date {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  // getDay(): Sunday=0, Monday=1 ... Saturday=6.
  const dayOfWeek = d.getDay();
  // Map so Monday = 0, Sunday = 6.
  const offset = (dayOfWeek + 6) % 7;
  d.setDate(d.getDate() - offset);
  return d;
}

/**
 * Compute how many "working seconds" have elapsed since the start of the work
 * week. We treat 5 days × 8 hours of working time per week. Anything outside
 * the 09:00-17:00 window on weekdays is excluded so the counter reflects
 * actual burn during business hours.
 */
function elapsedWorkSeconds(now: Date, weekStart: Date): number {
  const totalMs = now.getTime() - weekStart.getTime();
  if (totalMs <= 0) return 0;

  const WORKDAY_START_HOUR = 9;
  const WORKDAY_END_HOUR = 17; // 8h working day
  const SECONDS_PER_HOUR = 3600;

  let workSeconds = 0;
  // Walk each whole day from week start to now and add up business seconds.
  const cursor = new Date(weekStart);

  while (cursor.getTime() < now.getTime()) {
    const dayOfWeek = cursor.getDay(); // 0 Sun ... 6 Sat
    const isWeekday = dayOfWeek >= 1 && dayOfWeek <= 5;

    if (isWeekday) {
      const dayStart = new Date(cursor);
      dayStart.setHours(WORKDAY_START_HOUR, 0, 0, 0);
      const dayEnd = new Date(cursor);
      dayEnd.setHours(WORKDAY_END_HOUR, 0, 0, 0);

      const segStart = Math.max(dayStart.getTime(), cursor.getTime());
      const segEnd = Math.min(dayEnd.getTime(), now.getTime());

      if (segEnd > segStart) {
        workSeconds += (segEnd - segStart) / 1000;
      }
    }

    // Advance to next day at 00:00.
    const next = new Date(cursor);
    next.setDate(cursor.getDate() + 1);
    next.setHours(0, 0, 0, 0);
    cursor.setTime(next.getTime());
  }

  // Cap at the total working seconds in a week so the counter can't run away
  // if the page is left open past Friday close.
  const MAX_WORK_SECONDS = 5 * (WORKDAY_END_HOUR - WORKDAY_START_HOUR) * SECONDS_PER_HOUR;
  return Math.min(workSeconds, MAX_WORK_SECONDS);
}

export function CostOfInactionCounter({
  workflows,
  className,
}: CostOfInactionCounterProps) {
  // Sum of automatable annual cost across all surfaced workflows.
  const annualCost = useMemo(
    () => workflows.reduce((acc, w) => acc + (w.estimated_annual_cost ?? 0), 0),
    [workflows]
  );

  // Top 3 workflows by annual cost contribution. Each one's share of the
  // weekly burn = (its annual cost / total annual cost) — same proportion
  // regardless of which timeframe we look at.
  const topContributors = useMemo(() => {
    if (annualCost <= 0) return [];
    const ranked = [...workflows]
      .filter((w) => (w.estimated_annual_cost ?? 0) > 0)
      .sort(
        (a, b) =>
          (b.estimated_annual_cost ?? 0) - (a.estimated_annual_cost ?? 0)
      )
      .slice(0, 3);
    return ranked.map((w) => ({
      id: w.id,
      name: w.name,
      department: w.department,
      annualCost: w.estimated_annual_cost ?? 0,
      sharePercent:
        ((w.estimated_annual_cost ?? 0) / annualCost) * 100,
    }));
  }, [workflows, annualCost]);

  // Cost burned per second of working time. 52 work weeks × 5 days × 8 hrs.
  const costPerWorkSecond = useMemo(() => {
    const totalWorkSeconds = 52 * 5 * 8 * 3600;
    return annualCost / totalWorkSeconds;
  }, [annualCost]);

  // Start at 0 for both SSR and the first client render so React hydration
  // doesn't compare a server-rendered 0 against a client-computed live total.
  // The first useEffect tick (below) replaces it with the real elapsed value
  // immediately on mount, so the user perceives no delay.
  const [burnedThisWeek, setBurnedThisWeek] = useState<number>(0);

  // Tick the counter ~6.6 times a second for a subtly visceral feel without
  // turning into a jittery flicker.
  useEffect(() => {
    if (annualCost <= 0) return;

    const recompute = () => {
      const now = new Date();
      const weekStart = startOfWorkWeek(now);
      setBurnedThisWeek(elapsedWorkSeconds(now, weekStart) * costPerWorkSecond);
    };

    recompute();
    const id = window.setInterval(recompute, 150);
    return () => window.clearInterval(id);
  }, [annualCost, costPerWorkSecond]);

  // Pulse cue: increments a counter every tick so the number can briefly
  // brighten without us having to bind to the time itself.
  const [pulse, setPulse] = useState(0);
  useEffect(() => {
    if (annualCost <= 0) return;
    const id = window.setInterval(() => setPulse((p) => p + 1), 150);
    return () => window.clearInterval(id);
  }, [annualCost]);

  if (workflows.length === 0 || annualCost <= 0) {
    return null;
  }

  // Render with cents so the slow ticks feel alive even when the per-second
  // rate is small.
  const display = burnedThisWeek.toLocaleString('en-AU', {
    style: 'currency',
    currency: 'AUD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  return (
    <Card
      className={cn(
        'overflow-hidden border-amber-200/70 bg-amber-50/40 shadow-card',
        className
      )}
    >
      <CardBody className="relative px-6 py-6 md:px-7 md:py-7">
        <div className="absolute -right-6 -top-6 h-32 w-32 rounded-full bg-amber-200/30 blur-2xl" />
        <div className="relative space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
                <Clock3 className="h-4 w-4" strokeWidth={2.2} />
              </span>
              <div>
                <p className="text-eyebrow uppercase text-amber-700">
                  Cost of inaction
                </p>
                <h3 className="font-serif text-[19px] leading-tight text-hourglass-black">
                  Burning while you wait
                </h3>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 rounded-pill border border-amber-200 bg-white/70 px-2.5 py-0.5 text-[10.5px] font-medium uppercase tracking-[0.12em] text-amber-700">
              <Flame className="h-3 w-3" strokeWidth={2.4} />
              Live
            </span>
          </div>

          <div>
            <span
              className={cn(
                'block font-mono tabular-nums leading-none',
                'text-[44px] md:text-[54px] font-bold',
                'text-amber-900',
                'tracking-[-0.02em]',
                pulse % 2 === 0 ? 'opacity-100' : 'opacity-[0.94]',
                'transition-opacity duration-150'
              )}
              aria-live="polite"
            >
              {display}
            </span>
            <p className="mt-3 max-w-[40ch] text-[13px] leading-relaxed text-hourglass-body">
              burned this week on automatable tasks across{' '}
              <span className="font-semibold text-hourglass-black">
                {workflows.length}
              </span>{' '}
              {workflows.length === 1 ? 'workflow' : 'workflows'}{' '}
              <span className="text-hourglass-muted">·</span>{' '}
              Resets Monday 00:00.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-1">
            <Tile
              label="Annual exposure"
              value={formatCurrency(annualCost, { compact: true })}
            />
            <Tile
              label="Per working hour"
              value={formatCurrency(costPerWorkSecond * 3600, { compact: false })}
            />
            <Tile
              label="Per minute"
              value={formatCurrency(costPerWorkSecond * 60, { compact: false })}
            />
          </div>

          {topContributors.length > 0 && (
            <div className="space-y-3 pt-2">
              <div className="flex items-baseline justify-between">
                <p className="text-eyebrow uppercase text-amber-800">
                  Where it&rsquo;s burning
                </p>
                <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-hourglass-muted">
                  Top 3 of {workflows.length}
                </span>
              </div>
              <ol className="space-y-2.5">
                {topContributors.map((c, idx) => (
                  <li
                    key={c.id}
                    className="rounded-lg border border-amber-100 bg-white/70 px-3.5 py-2.5"
                  >
                    <div className="flex items-baseline justify-between gap-3">
                      <div className="flex items-baseline gap-2 min-w-0">
                        <span className="font-mono text-[10px] font-semibold tabular-nums text-amber-700">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="truncate text-[13px] font-medium text-hourglass-black">
                          {c.name}
                        </span>
                      </div>
                      <span className="font-mono text-[12.5px] font-semibold tabular-nums text-amber-900 shrink-0">
                        {formatCurrency(c.annualCost, { compact: true })}/yr
                      </span>
                    </div>
                    <div className="mt-2 flex items-center gap-2.5">
                      <div className="relative h-1 flex-1 overflow-hidden rounded-full bg-amber-100/70">
                        <div
                          className="absolute inset-y-0 left-0 rounded-full bg-amber-500/80"
                          style={{ width: `${c.sharePercent}%` }}
                        />
                      </div>
                      <span className="font-mono text-[10.5px] tabular-nums text-hourglass-muted shrink-0">
                        {c.sharePercent.toFixed(0)}%{c.department ? ` · ${c.department}` : ''}
                      </span>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      </CardBody>
    </Card>
  );
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-amber-100 bg-white/70 px-3 py-2.5">
      <p className="font-mono tabular-nums text-[15px] text-hourglass-black">
        {value}
      </p>
      <p className="mt-0.5 text-[10.5px] uppercase tracking-wider text-hourglass-muted">
        {label}
      </p>
    </div>
  );
}
