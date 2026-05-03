'use client';

import { useEffect, useMemo, useState } from 'react';
import { BarChart2, Loader2, Users2 } from 'lucide-react';
import { Card, CardBody } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { cn, formatCurrency, formatHours } from '@/lib/utils';
import type { BenchmarksResponse } from '@/types';

export interface BenchmarksWidgetProps {
  industry?: string | null;
  teamSize?: string | null;
  ourMetrics: {
    weekly_hours: number;
    annual_savings: number;
    workflows_count: number;
    avg_score: number;
  };
  className?: string;
}

type FetchState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; data: BenchmarksResponse }
  | { status: 'error' };

export function BenchmarksWidget({
  industry,
  teamSize,
  ourMetrics,
  className,
}: BenchmarksWidgetProps) {
  const [state, setState] = useState<FetchState>({ status: 'idle' });

  // Build a stable URL for the benchmarks endpoint so we only re-fetch when
  // the filter actually changes.
  const url = useMemo(() => {
    const qs = new URLSearchParams();
    if (industry) qs.set('industry', industry);
    if (teamSize) qs.set('team_size', teamSize);
    const qstr = qs.toString();
    return `/api/benchmarks${qstr ? `?${qstr}` : ''}`;
  }, [industry, teamSize]);

  useEffect(() => {
    let cancelled = false;
    setState({ status: 'loading' });

    fetch(url, { method: 'GET' })
      .then(async (r) => {
        if (!r.ok) throw new Error(`benchmarks ${r.status}`);
        return r.json() as Promise<BenchmarksResponse | { ok?: boolean; benchmarks?: BenchmarksResponse }>;
      })
      .then((payload) => {
        if (cancelled) return;
        // Accept either a bare BenchmarksResponse or { ok, benchmarks }.
        const data: BenchmarksResponse | undefined =
          payload && typeof payload === 'object' && 'count' in payload
            ? (payload as BenchmarksResponse)
            : (payload as { benchmarks?: BenchmarksResponse }).benchmarks;
        if (!data) {
          setState({ status: 'error' });
          return;
        }
        setState({ status: 'ready', data });
      })
      .catch(() => {
        if (cancelled) return;
        setState({ status: 'error' });
      });

    return () => {
      cancelled = true;
    };
  }, [url]);

  // Hide the widget entirely on fetch errors so we never render a broken card.
  if (state.status === 'error') return null;

  if (state.status === 'idle' || state.status === 'loading') {
    return <BenchmarksSkeleton className={className} />;
  }

  const data = state.data;

  if (data.count < 3) {
    return (
      <Card className={cn('border-hourglass-border bg-white', className)}>
        <CardBody className="px-6 py-6 md:px-7 md:py-7">
          <Header count={data.count} loading={false} />
          <div className="mt-5 rounded-lg border border-dashed border-hourglass-border bg-hourglass-bg/40 px-4 py-6 text-center">
            <p className="text-[13.5px] text-hourglass-body">
              Not enough comparison data yet.
            </p>
            <p className="mt-1 text-[12px] text-hourglass-muted">
              Benchmarks unlock once 3 or more similar audits exist.
            </p>
          </div>
        </CardBody>
      </Card>
    );
  }

  const rows: BenchmarkRowProps[] = [
    {
      label: 'Weekly hours saved',
      yours: ourMetrics.weekly_hours,
      avg: data.avg_weekly_hours_saved,
      format: (v) => formatHours(v),
      higherIsBetter: true,
    },
    {
      label: 'Annual savings',
      yours: ourMetrics.annual_savings,
      avg: data.avg_annual_savings,
      format: (v) => formatCurrency(v, { compact: true }),
      higherIsBetter: true,
    },
    {
      label: 'Workflows surfaced',
      yours: ourMetrics.workflows_count,
      avg: data.avg_workflows_count,
      format: (v) => Math.round(v).toString(),
      higherIsBetter: true,
    },
    {
      label: 'Avg automation score',
      yours: ourMetrics.avg_score,
      avg: data.avg_score,
      format: (v) => `${v.toFixed(1)} / 10`,
      higherIsBetter: true,
    },
  ];

  return (
    <Card className={cn('border-hourglass-border bg-white', className)}>
      <CardBody className="px-6 py-6 md:px-7 md:py-7">
        <Header count={data.count} loading={false} />

        <ul className="mt-5 space-y-4">
          {rows.map((row) => (
            <BenchmarkRow key={row.label} {...row} />
          ))}
        </ul>

        {data.top_pattern_types?.length > 0 && (
          <div className="mt-5 border-t border-hourglass-border-soft pt-4">
            <p className="text-[11px] uppercase tracking-wider text-hourglass-muted">
              Most common patterns in this cohort
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {data.top_pattern_types.slice(0, 4).map((p) => (
                <Badge key={p.type} tone="outline" size="sm">
                  {prettifyPattern(p.type)}
                  <span className="ml-1 font-mono tabular-nums text-hourglass-muted">
                    {p.count}
                  </span>
                </Badge>
              ))}
            </div>
          </div>
        )}
      </CardBody>
    </Card>
  );
}

interface BenchmarkRowProps {
  label: string;
  yours: number;
  avg: number;
  format: (v: number) => string;
  higherIsBetter: boolean;
}

function BenchmarkRow({
  label,
  yours,
  avg,
  format,
  higherIsBetter,
}: BenchmarkRowProps) {
  // Normalise both values onto the same 0-100 scale, anchored on the larger.
  const max = Math.max(yours, avg, 1);
  const yoursPct = Math.round((yours / max) * 100);
  const avgPct = Math.round((avg / max) * 100);

  const diff = avg === 0 ? 0 : ((yours - avg) / avg) * 100;
  const isAbove = higherIsBetter ? yours >= avg : yours <= avg;
  const tone = isAbove ? 'green' : 'amber';
  const pillLabel = isAbove ? 'Above average' : 'Below average';
  const diffLabel =
    diff === 0
      ? 'on par'
      : `${diff > 0 ? '+' : ''}${Math.round(diff)}% vs avg`;

  return (
    <li className="space-y-2">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-[13px] text-hourglass-body">{label}</span>
        <Badge tone={tone} size="sm">
          {pillLabel}
        </Badge>
      </div>
      <div className="relative h-2 w-full rounded-full bg-hourglass-border-soft overflow-hidden">
        {/* Average marker line */}
        <span
          className="absolute top-0 h-full w-px bg-hourglass-muted/70"
          style={{ left: `${avgPct}%` }}
          aria-hidden
        />
        <div
          className={cn(
            'h-full rounded-full transition-[width] duration-700 ease-out',
            isAbove ? 'bg-hourglass-green' : 'bg-amber-500'
          )}
          style={{ width: `${yoursPct}%` }}
        />
      </div>
      <div className="flex items-baseline justify-between text-[12px] font-mono tabular-nums">
        <span className="text-hourglass-black">
          You{' '}
          <span className="text-hourglass-muted">·</span>{' '}
          {format(yours)}
        </span>
        <span className="text-hourglass-muted">
          Avg {format(avg)} <span className="text-hourglass-muted/70">·</span>{' '}
          {diffLabel}
        </span>
      </div>
    </li>
  );
}

function Header({ count, loading }: { count: number; loading: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-2.5">
        <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-hourglass-green-light text-hourglass-green">
          <BarChart2 className="h-4 w-4" strokeWidth={2.2} />
        </span>
        <div>
          <p className="text-eyebrow uppercase text-hourglass-green">
            Benchmarks
          </p>
          <h3 className="font-serif text-[19px] leading-tight text-hourglass-black">
            {loading ? 'Loading comparison…' : `Compared to ${count} similar audits`}
          </h3>
        </div>
      </div>
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin text-hourglass-muted" strokeWidth={2.2} />
      ) : (
        <Users2 className="h-4 w-4 text-hourglass-muted" strokeWidth={2} />
      )}
    </div>
  );
}

function BenchmarksSkeleton({ className }: { className?: string }) {
  return (
    <Card className={cn('border-hourglass-border bg-white', className)}>
      <CardBody className="px-6 py-6 md:px-7 md:py-7">
        <Header count={0} loading />
        <ul className="mt-5 space-y-4">
          {[0, 1, 2, 3].map((i) => (
            <li key={i} className="space-y-2">
              <div className="h-3 w-32 rounded bg-hourglass-border-soft animate-pulse-soft" />
              <div className="h-2 w-full rounded-full bg-hourglass-border-soft" />
              <div className="h-3 w-3/4 rounded bg-hourglass-border-soft animate-pulse-soft" />
            </li>
          ))}
        </ul>
      </CardBody>
    </Card>
  );
}

function prettifyPattern(type: string): string {
  return type
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}
