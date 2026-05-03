'use client';

import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Clock,
  Gauge,
  TrendingUp,
  Workflow as WorkflowIcon,
} from 'lucide-react';
import { Card, CardBody } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import {
  cn,
  feasibilityColor,
  formatCurrency,
  frequencyLabel,
  scoreColor,
} from '@/lib/utils';
import type { Workflow, AutomationFeasibility } from '@/types';

export interface WorkflowPreviewProps {
  workflows: Workflow[];
}

type SortKey =
  | 'name'
  | 'department'
  | 'frequency'
  | 'estimated_weekly_hours'
  | 'automation_score'
  | 'automation_feasibility';

type SortDir = 'asc' | 'desc';
type FeasibilityFilter = 'all' | AutomationFeasibility;

const COLUMNS: Array<{
  key: SortKey;
  label: string;
  align?: 'left' | 'right' | 'center';
  className?: string;
}> = [
  { key: 'name', label: 'Workflow', align: 'left', className: 'min-w-[280px]' },
  { key: 'department', label: 'Department', align: 'left' },
  { key: 'frequency', label: 'Frequency', align: 'left' },
  { key: 'estimated_weekly_hours', label: 'Hrs/wk', align: 'right' },
  { key: 'automation_score', label: 'Score', align: 'left' },
  { key: 'automation_feasibility', label: 'Feasibility', align: 'left' },
];

const FEASIBILITY_LABEL: Record<string, string> = {
  easy: 'Easy',
  moderate: 'Moderate',
  complex: 'Complex',
};

const FEASIBILITY_ORDER: Record<string, number> = {
  easy: 0,
  moderate: 1,
  complex: 2,
};

const FREQUENCY_ORDER: Record<string, number> = {
  multiple_daily: 0,
  daily: 1,
  weekly: 2,
  monthly: 3,
  quarterly: 4,
  ad_hoc: 5,
};

const FILTER_OPTIONS: Array<{ key: FeasibilityFilter; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'easy', label: 'Easy' },
  { key: 'moderate', label: 'Moderate' },
  { key: 'complex', label: 'Complex' },
];

export function WorkflowPreview({ workflows }: WorkflowPreviewProps) {
  const [sortKey, setSortKey] = useState<SortKey>('automation_score');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [filter, setFilter] = useState<FeasibilityFilter>('all');

  // Top-line totals — computed against the unfiltered set so the strip
  // always shows the full audit picture, regardless of which filter is on.
  const totals = useMemo(() => {
    const totalHours = workflows.reduce(
      (acc, w) => acc + w.estimated_weekly_hours,
      0
    );
    const totalSavings = workflows.reduce(
      (acc, w) => acc + (w.estimated_annual_savings ?? 0),
      0
    );
    const avgScore =
      workflows.length === 0
        ? 0
        : workflows.reduce((acc, w) => acc + w.automation_score, 0) /
          workflows.length;
    const counts = workflows.reduce(
      (acc, w) => {
        acc[w.automation_feasibility] = (acc[w.automation_feasibility] ?? 0) + 1;
        return acc;
      },
      { easy: 0, moderate: 0, complex: 0 } as Record<AutomationFeasibility, number>
    );
    return { totalHours, totalSavings, avgScore, counts };
  }, [workflows]);

  const filtered = useMemo(() => {
    if (filter === 'all') return workflows;
    return workflows.filter((w) => w.automation_feasibility === filter);
  }, [workflows, filter]);

  const sorted = useMemo(() => {
    const arr = [...filtered];
    arr.sort((a, b) => {
      const dir = sortDir === 'asc' ? 1 : -1;
      switch (sortKey) {
        case 'name':
          return a.name.localeCompare(b.name) * dir;
        case 'department':
          return (a.department ?? '').localeCompare(b.department ?? '') * dir;
        case 'frequency':
          return (
            ((FREQUENCY_ORDER[a.frequency] ?? 99) -
              (FREQUENCY_ORDER[b.frequency] ?? 99)) *
            dir
          );
        case 'estimated_weekly_hours':
          return (a.estimated_weekly_hours - b.estimated_weekly_hours) * dir;
        case 'automation_score':
          return (a.automation_score - b.automation_score) * dir;
        case 'automation_feasibility':
          return (
            ((FEASIBILITY_ORDER[a.automation_feasibility] ?? 99) -
              (FEASIBILITY_ORDER[b.automation_feasibility] ?? 99)) *
            dir
          );
        default:
          return 0;
      }
    });
    return arr;
  }, [filtered, sortKey, sortDir]);

  const toggleSort = (key: SortKey) => {
    if (key === sortKey) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      const numericKeys: SortKey[] = ['estimated_weekly_hours', 'automation_score'];
      setSortDir(numericKeys.includes(key) ? 'desc' : 'asc');
    }
  };

  if (workflows.length === 0) {
    return (
      <Card tone="subtle" className="border-dashed">
        <CardBody className="flex flex-col items-center text-center py-14 gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-hourglass-muted border border-hourglass-border-soft">
            <WorkflowIcon className="h-5 w-5" strokeWidth={1.8} />
          </span>
          <div>
            <p className="font-sans font-medium text-[14px] text-hourglass-black">
              No workflows extracted yet
            </p>
            <p className="mt-1 text-[13px] text-hourglass-muted max-w-[320px]">
              Workflows surface automatically once interviews are analysed.
            </p>
          </div>
        </CardBody>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Summary strip — top-line totals at a glance */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <SummaryTile
          icon={<Clock className="h-3.5 w-3.5" strokeWidth={2.2} />}
          label="Hours per week"
          value={
            Number.isInteger(totals.totalHours)
              ? `${totals.totalHours}`
              : totals.totalHours.toFixed(1)
          }
        />
        <SummaryTile
          icon={<TrendingUp className="h-3.5 w-3.5" strokeWidth={2.2} />}
          label="Annual savings"
          value={formatCurrency(totals.totalSavings, { compact: true })}
          tone="green"
        />
        <SummaryTile
          icon={<Gauge className="h-3.5 w-3.5" strokeWidth={2.2} />}
          label="Average score"
          value={`${totals.avgScore.toFixed(1)} / 10`}
        />
        <SummaryTile
          icon={<WorkflowIcon className="h-3.5 w-3.5" strokeWidth={2.2} />}
          label="Feasibility split"
          value={`${totals.counts.easy}E · ${totals.counts.moderate}M · ${totals.counts.complex}C`}
        />
      </div>

      {/* Filter row */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-1">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-hourglass-muted">
            Filter
          </span>
          <div className="flex items-center gap-1.5">
            {FILTER_OPTIONS.map((opt) => {
              const active = filter === opt.key;
              const count =
                opt.key === 'all'
                  ? workflows.length
                  : totals.counts[opt.key];
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setFilter(opt.key)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-pill border px-3 py-1 text-[12px] font-medium transition-all duration-200',
                    active
                      ? 'border-hourglass-green/30 bg-hourglass-green-light text-hourglass-green'
                      : 'border-hourglass-border-soft bg-white text-hourglass-body hover:border-hourglass-border hover:text-hourglass-black'
                  )}
                >
                  {opt.label}
                  <span
                    className={cn(
                      'font-mono text-[10.5px] tabular-nums',
                      active ? 'text-hourglass-green' : 'text-hourglass-muted'
                    )}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
        <p className="text-[11.5px] text-hourglass-muted">
          Click any column header to sort
        </p>
      </div>

      {/* Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead>
              <tr className="border-b border-hourglass-border-soft bg-hourglass-bg/40">
                <th
                  scope="col"
                  className="w-[44px] px-3 py-3 text-left font-medium text-[11px] uppercase tracking-[0.14em] text-hourglass-muted"
                >
                  #
                </th>
                {COLUMNS.map((col) => (
                  <th
                    key={col.key}
                    scope="col"
                    className={cn(
                      'px-4 py-3 font-medium text-[11px] uppercase tracking-[0.14em] text-hourglass-muted',
                      col.align === 'right' && 'text-right',
                      col.align === 'center' && 'text-center'
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => toggleSort(col.key)}
                      className={cn(
                        'inline-flex items-center gap-1.5 transition-colors duration-150',
                        'hover:text-hourglass-black',
                        sortKey === col.key && 'text-hourglass-black',
                        col.align === 'right' && 'flex-row-reverse'
                      )}
                      aria-label={`Sort by ${col.label}`}
                    >
                      {col.label}
                      <SortIndicator active={sortKey === col.key} dir={sortDir} />
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sorted.length === 0 ? (
                <tr>
                  <td colSpan={COLUMNS.length + 1} className="px-4 py-10 text-center">
                    <p className="text-[13px] text-hourglass-muted">
                      No workflows match this filter.
                    </p>
                  </td>
                </tr>
              ) : (
                sorted.map((workflow, idx) => (
                  <tr
                    key={workflow.id}
                    className={cn(
                      'border-b border-hourglass-border-soft last:border-b-0',
                      'transition-colors duration-150 hover:bg-hourglass-green-light/30',
                      idx % 2 === 1 && 'bg-hourglass-bg/15'
                    )}
                  >
                    <td className="px-3 py-3.5 align-top">
                      <span
                        className={cn(
                          'flex h-6 w-6 items-center justify-center rounded-md font-mono text-[11px] font-medium tabular-nums',
                          idx === 0
                            ? 'bg-hourglass-green text-white'
                            : 'bg-hourglass-bg text-hourglass-muted'
                        )}
                      >
                        {idx + 1}
                      </span>
                    </td>
                    <td
                      className={cn('px-4 py-3.5 align-top', COLUMNS[0].className)}
                    >
                      <div className="font-medium text-hourglass-black leading-snug">
                        {workflow.name}
                      </div>
                      {workflow.description && (
                        <div className="mt-1 text-[12px] text-hourglass-muted leading-snug line-clamp-1">
                          {workflow.description}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      {workflow.department ? (
                        <Badge tone="gray">{workflow.department}</Badge>
                      ) : (
                        <span className="text-hourglass-muted">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 align-top text-hourglass-body">
                      {frequencyLabel(workflow.frequency)}
                    </td>
                    <td className="px-4 py-3.5 align-top text-right">
                      <span className="font-mono tabular-nums text-hourglass-black">
                        {Number.isInteger(workflow.estimated_weekly_hours)
                          ? workflow.estimated_weekly_hours
                          : workflow.estimated_weekly_hours.toFixed(1)}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <ScoreCell score={workflow.automation_score} />
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <span
                        className={cn(
                          'inline-flex items-center px-2.5 py-0.5 rounded-pill border text-[11px] font-medium',
                          feasibilityColor(workflow.automation_feasibility)
                        )}
                      >
                        {FEASIBILITY_LABEL[workflow.automation_feasibility] ??
                          workflow.automation_feasibility}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

/* --------------------------------------------------------------------- */

function SummaryTile({
  icon,
  label,
  value,
  tone = 'default',
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  tone?: 'default' | 'green';
}) {
  return (
    <div
      className={cn(
        'rounded-card border bg-white px-4 py-3.5',
        tone === 'green'
          ? 'border-hourglass-green/25 bg-hourglass-green-light/40'
          : 'border-hourglass-border'
      )}
    >
      <div className="flex items-center gap-2">
        <span
          className={cn(
            'flex h-6 w-6 items-center justify-center rounded-md',
            tone === 'green'
              ? 'bg-hourglass-green text-white'
              : 'bg-hourglass-green-light text-hourglass-green'
          )}
        >
          {icon}
        </span>
        <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-hourglass-muted">
          {label}
        </span>
      </div>
      <div
        className={cn(
          'mt-2 font-mono text-[18px] font-medium tabular-nums leading-none',
          tone === 'green' ? 'text-hourglass-green' : 'text-hourglass-black'
        )}
      >
        {value}
      </div>
    </div>
  );
}

function ScoreCell({ score }: { score: number }) {
  const pct = Math.max(0, Math.min(100, (score / 10) * 100));
  const barTone =
    score >= 7
      ? 'bg-hourglass-green'
      : score >= 4
        ? 'bg-amber-500'
        : 'bg-red-500';
  return (
    <div className="flex flex-col items-end gap-1.5 min-w-[88px]">
      <div className="flex items-baseline gap-1">
        <span
          className={cn(
            'font-mono tabular-nums font-medium text-[15px]',
            scoreColor(score)
          )}
        >
          {score.toFixed(1)}
        </span>
        <span className="font-mono text-[11px] text-hourglass-muted">/ 10</span>
      </div>
      <div className="h-1 w-full overflow-hidden rounded-full bg-hourglass-bg">
        <div
          className={cn('h-full rounded-full transition-[width] duration-700', barTone)}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

function SortIndicator({ active, dir }: { active: boolean; dir: SortDir }) {
  if (!active) {
    return (
      <span className="inline-block h-3 w-3 opacity-30">
        <ArrowUp className="h-3 w-3" strokeWidth={2.2} />
      </span>
    );
  }
  return dir === 'asc' ? (
    <ArrowUp className="h-3 w-3 text-hourglass-green" strokeWidth={2.4} />
  ) : (
    <ArrowDown className="h-3 w-3 text-hourglass-green" strokeWidth={2.4} />
  );
}
