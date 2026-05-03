'use client';

import { useMemo, useState } from 'react';
import { Clock, Wrench, Users, TrendingUp } from 'lucide-react';
import { Card, CardBody, CardFooter, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import {
  cn,
  formatCurrency,
  formatHours,
  frequencyLabel,
  scoreColor,
} from '@/lib/utils';
import type { AutomationFeasibility, Workflow } from '@/types';

export interface WorkflowInventoryProps {
  workflows: Workflow[];
}

type FeasibilityFilter = 'all' | AutomationFeasibility;
type SortKey = 'score' | 'hours' | 'department';

const FEASIBILITY_PILLS: Array<{ key: FeasibilityFilter; label: string }> = [
  { key: 'all', label: 'All workflows' },
  { key: 'easy', label: 'Quick wins' },
  { key: 'moderate', label: 'Moderate' },
  { key: 'complex', label: 'Complex' },
];

const SORT_OPTIONS: Array<{ key: SortKey; label: string }> = [
  { key: 'score', label: 'Automation score' },
  { key: 'hours', label: 'Hours saved' },
  { key: 'department', label: 'Department' },
];

const FEASIBILITY_TONE: Record<AutomationFeasibility, 'green' | 'amber' | 'purple'> = {
  easy: 'green',
  moderate: 'amber',
  complex: 'purple',
};

const FEASIBILITY_LABEL: Record<AutomationFeasibility, string> = {
  easy: 'Quick win',
  moderate: 'Moderate',
  complex: 'Complex',
};

export function WorkflowInventory({ workflows }: WorkflowInventoryProps) {
  const [feasibility, setFeasibility] = useState<FeasibilityFilter>('all');
  const [sortKey, setSortKey] = useState<SortKey>('score');

  const departments = useMemo(() => {
    const set = new Set<string>();
    for (const w of workflows) {
      if (w.department) set.add(w.department);
    }
    return Array.from(set);
  }, [workflows]);

  const filtered = useMemo(() => {
    const list = feasibility === 'all'
      ? workflows
      : workflows.filter((w) => w.automation_feasibility === feasibility);

    const sorted = [...list];
    if (sortKey === 'score') {
      sorted.sort((a, b) => b.automation_score - a.automation_score);
    } else if (sortKey === 'hours') {
      sorted.sort((a, b) => b.estimated_weekly_hours - a.estimated_weekly_hours);
    } else {
      sorted.sort((a, b) => (a.department ?? '').localeCompare(b.department ?? ''));
    }
    return sorted;
  }, [workflows, feasibility, sortKey]);

  return (
    <section className="container-content py-12 md:py-20">
      <div className="max-w-3xl mb-8">
        <div className="eyebrow mb-5">Workflow Inventory</div>
        <h2 className="font-serif text-display-md text-hourglass-black leading-tight">
          {workflows.length} workflow{workflows.length === 1 ? '' : 's'} identified
          {departments.length > 0 ? (
            <>
              {' '}across {departments.length} department{departments.length === 1 ? '' : 's'}
            </>
          ) : null}
          .
        </h2>
        <p className="mt-4 text-[16px] text-hourglass-body leading-relaxed max-w-prose">
          Each workflow is scored on six dimensions: repetitiveness, data structure, rule logic,
          API readiness, time impact, and error rate. Higher scores indicate stronger automation fit.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="flex flex-wrap items-center gap-2">
          {FEASIBILITY_PILLS.map((pill) => {
            const active = feasibility === pill.key;
            return (
              <button
                key={pill.key}
                type="button"
                onClick={() => setFeasibility(pill.key)}
                className={cn(
                  'rounded-pill px-4 py-1.5 text-[13px] font-medium border transition-all duration-150',
                  active
                    ? 'bg-hourglass-black text-white border-hourglass-black'
                    : 'bg-white text-hourglass-body border-hourglass-border hover:border-hourglass-black/30'
                )}
              >
                {pill.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[12px] uppercase tracking-wider text-hourglass-muted">Sort</span>
          <div className="flex items-center rounded-pill bg-white border border-hourglass-border p-1">
            {SORT_OPTIONS.map((opt) => {
              const active = sortKey === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setSortKey(opt.key)}
                  className={cn(
                    'rounded-pill px-3 py-1 text-[12px] font-medium transition-all duration-150',
                    active
                      ? 'bg-hourglass-green-light text-hourglass-green'
                      : 'text-hourglass-muted hover:text-hourglass-black'
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <Card tone="subtle">
          <CardBody className="text-center py-16">
            <p className="text-hourglass-muted">No workflows match this filter.</p>
          </CardBody>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((wf) => (
            <WorkflowCard key={wf.id} workflow={wf} />
          ))}
        </div>
      )}
    </section>
  );
}

function WorkflowCard({ workflow }: { workflow: Workflow }) {
  const tone = FEASIBILITY_TONE[workflow.automation_feasibility];
  return (
    <Card className="flex flex-col h-full">
      <CardHeader className="px-6 pt-6 pb-2">
        <div className="flex items-start justify-between gap-3">
          <h4 className="font-serif text-[20px] leading-snug text-hourglass-black flex-1">
            {workflow.name}
          </h4>
          <span
            className={cn(
              'font-mono tabular-nums text-2xl font-medium leading-none',
              scoreColor(workflow.automation_score)
            )}
          >
            {workflow.automation_score.toFixed(1)}
          </span>
        </div>
        <div className="mt-3 flex items-center gap-2 flex-wrap">
          {workflow.department ? <Badge tone="outline">{workflow.department}</Badge> : null}
          <Badge tone="gray">{frequencyLabel(workflow.frequency)}</Badge>
        </div>
      </CardHeader>

      <CardBody className="px-6 py-4 flex-1">
        <p className="text-[14px] text-hourglass-body leading-relaxed line-clamp-3">
          {workflow.description}
        </p>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <Metric
            icon={<Clock className="h-3.5 w-3.5" strokeWidth={2.1} />}
            label="hrs/week"
            value={formatHours(workflow.estimated_weekly_hours)}
          />
          <Metric
            icon={<TrendingUp className="h-3.5 w-3.5" strokeWidth={2.1} />}
            label="annual savings"
            value={formatCurrency(workflow.estimated_annual_savings, { compact: true })}
          />
          <Metric
            icon={<Wrench className="h-3.5 w-3.5" strokeWidth={2.1} />}
            label="tools"
            value={String(workflow.tools_involved.length)}
          />
          <Metric
            icon={<Users className="h-3.5 w-3.5" strokeWidth={2.1} />}
            label="people"
            value={String(workflow.mentioned_by.length || workflow.people_involved.length)}
          />
        </div>

        {workflow.pain_points.length > 0 ? (
          <div className="mt-5">
            <p className="text-eyebrow uppercase text-hourglass-muted mb-2">Pain points</p>
            <ul className="space-y-1.5">
              {workflow.pain_points.slice(0, 2).map((p, i) => (
                <li key={i} className="text-[13px] text-hourglass-body leading-snug flex gap-2">
                  <span className="mt-1.5 inline-block h-1 w-1 rounded-full bg-amber-500 flex-shrink-0" />
                  <span className="line-clamp-2">{p}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </CardBody>

      <CardFooter className="px-6 py-4 flex flex-col gap-2.5">
        <Badge tone={tone}>{FEASIBILITY_LABEL[workflow.automation_feasibility]} to automate</Badge>
        <p className="text-[12.5px] text-hourglass-muted leading-snug line-clamp-2">
          {workflow.automation_recommendation}
        </p>
      </CardFooter>
    </Card>
  );
}

function Metric({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-lg bg-hourglass-bg border border-hourglass-border-soft px-3 py-2.5">
      <div className="flex items-center gap-1.5 text-hourglass-muted text-[10.5px] uppercase tracking-wider mb-0.5">
        {icon}
        <span>{label}</span>
      </div>
      <p className="font-mono tabular-nums text-[15px] text-hourglass-black font-medium">{value}</p>
    </div>
  );
}
