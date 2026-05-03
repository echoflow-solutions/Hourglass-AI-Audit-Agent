'use client';

import { Users, Workflow, Clock, Sparkles, type LucideIcon } from 'lucide-react';
import { StatCounter } from '@/components/ui/StatCounter';

/**
 * Hero stats. First three reflect the seeded Freshly Pressed demo audit;
 * the fourth is Bernard's track record. The visual language differentiates
 * the two without breaking the overall rhythm.
 */

type Source = 'demo' | 'builder';

interface StatItem {
  value: number;
  label: string;
  helper?: string;
  unit?: string;
  suffix?: string;
  suffixClassName?: string;
  icon: LucideIcon;
  source: Source;
}

const STATS: StatItem[] = [
  {
    value: 4,
    label: 'Team members interviewed',
    helper: 'Sarah · James · Priya · Tom',
    icon: Users,
    source: 'demo',
  },
  {
    value: 10,
    label: 'Workflows mapped',
    helper: 'Across operations, finance, customer service',
    icon: Workflow,
    source: 'demo',
  },
  {
    value: 67,
    label: 'Automation potential',
    helper: 'Hours per week recoverable',
    unit: 'hrs/wk',
    icon: Clock,
    source: 'demo',
  },
  {
    value: 13,
    label: 'AI products shipped',
    helper: 'By the builder, Bernard',
    suffix: '+',
    suffixClassName: 'text-hourglass-green',
    icon: Sparkles,
    source: 'builder',
  },
];

export function StatsBar() {
  return (
    <section className="relative">
      <div className="container-content">
        {/* Top eyebrow row — gives the bar context, balances the card visually */}
        <div className="mb-3 flex items-center justify-between px-1">
          <div className="flex items-center gap-2 text-eyebrow uppercase text-hourglass-muted">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-hourglass-green opacity-50" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-hourglass-green" />
            </span>
            Inside the demo audit
          </div>
          <div className="hidden sm:block text-eyebrow uppercase text-hourglass-muted/70">
            Live · Freshly Pressed
          </div>
        </div>

        {/* Stat card */}
        <div
          className={[
            'group/card relative overflow-hidden rounded-card border border-hourglass-border',
            'bg-white/75 backdrop-blur-sm shadow-card',
          ].join(' ')}
        >
          {/* Faint internal grid texture for depth */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-[0.6]"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(26, 26, 26, 0.025) 1px, transparent 1px)',
              backgroundSize: '25% 100%',
            }}
          />

          <div className="relative grid grid-cols-2 md:grid-cols-4 divide-y divide-hourglass-border-soft md:divide-y-0 md:divide-x">
            {STATS.map((stat) => {
              const Icon = stat.icon;
              const isBuilder = stat.source === 'builder';
              return (
                <div
                  key={stat.label}
                  className={[
                    'group/stat relative flex flex-col items-start',
                    'px-5 py-5 md:px-7 md:py-6',
                    'transition-colors duration-300',
                    isBuilder
                      ? 'bg-hourglass-green-light/40 hover:bg-hourglass-green-light/70'
                      : 'hover:bg-hourglass-green-light/30',
                  ].join(' ')}
                >
                  {/* Source pip — tiny tag in the corner */}
                  <span
                    className={[
                      'absolute right-4 top-4 inline-flex items-center gap-1 rounded-pill px-2 py-0.5',
                      'text-[9px] font-semibold uppercase tracking-[0.12em]',
                      isBuilder
                        ? 'bg-hourglass-green/12 text-hourglass-green'
                        : 'bg-hourglass-black/5 text-hourglass-muted',
                    ].join(' ')}
                  >
                    {isBuilder ? 'Builder' : 'Demo'}
                  </span>

                  {/* Icon tile */}
                  <span
                    className={[
                      'mb-4 flex h-9 w-9 items-center justify-center rounded-lg',
                      'transition-all duration-300',
                      isBuilder
                        ? 'bg-hourglass-green text-white shadow-[0_4px_10px_-4px_rgba(61,155,127,0.55)]'
                        : 'bg-hourglass-green-light text-hourglass-green group-hover/stat:bg-hourglass-green group-hover/stat:text-white',
                    ].join(' ')}
                  >
                    <Icon className="h-[17px] w-[17px]" strokeWidth={2.2} />
                  </span>

                  {/* Number + unit */}
                  <div className="flex items-baseline gap-1.5">
                    <StatCounter
                      value={stat.value}
                      suffix={stat.suffix}
                      suffixClassName={stat.suffixClassName}
                      size="md"
                    />
                    {stat.unit && (
                      <span className="text-[14px] font-medium text-hourglass-muted leading-none">
                        {stat.unit}
                      </span>
                    )}
                  </div>

                  {/* Label */}
                  <div className="mt-3 text-[12px] font-semibold uppercase tracking-[0.12em] text-hourglass-black">
                    {stat.label}
                  </div>

                  {/* Helper / context line */}
                  {stat.helper && (
                    <div className="mt-1 text-[11.5px] leading-snug text-hourglass-muted">
                      {stat.helper}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
