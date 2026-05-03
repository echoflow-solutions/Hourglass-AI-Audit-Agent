'use client';

import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Sparkles } from 'lucide-react';
import { Card, CardBody } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { BuildThisModal } from './BuildThisModal';
import {
  formatCurrency,
  formatHours,
} from '@/lib/utils';
import type { AuditReport, AutomationFeasibility, Workflow } from '@/types';

export interface AutomationScorecardProps {
  report: AuditReport;
  workflows: Workflow[];
  auditId: string;
}

interface OpenPlan {
  workflowId: string;
  workflowName: string;
}

const FEASIBILITY_COLOR: Record<AutomationFeasibility, string> = {
  easy: '#3D9B7F',
  moderate: '#D08A2E',
  complex: '#7A6B9C',
};

const FEASIBILITY_LABEL: Record<AutomationFeasibility, string> = {
  easy: 'Quick win',
  moderate: 'Moderate',
  complex: 'Complex',
};

const FEASIBILITY_TONE: Record<AutomationFeasibility, 'green' | 'amber' | 'purple'> = {
  easy: 'green',
  moderate: 'amber',
  complex: 'purple',
};

export function AutomationScorecard({
  report,
  workflows,
  auditId,
}: AutomationScorecardProps) {
  const [openPlan, setOpenPlan] = useState<OpenPlan | null>(null);

  const data = useMemo(() => {
    return workflows
      .slice()
      .sort((a, b) => b.automation_score - a.automation_score)
      .map((w) => ({
        name: shortName(w.name),
        fullName: w.name,
        score: w.automation_score,
        weeklyHours: w.estimated_weekly_hours,
        annualSavings: w.estimated_annual_savings,
        feasibility: w.automation_feasibility,
      }));
  }, [workflows]);

  // Look up workflow name from id when wiring the Build-this button so the
  // header in the modal reads naturally even if the recommendation title is
  // a re-phrasing.
  const workflowNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const w of workflows) map.set(w.id, w.name);
    return map;
  }, [workflows]);

  const chartHeight = Math.max(280, 36 * data.length + 80);

  return (
    <section className="container-content py-12 md:py-20">
      <div className="max-w-3xl mb-10">
        <div className="eyebrow mb-5">Automation Scorecard</div>
        <h2 className="font-serif text-display-md text-hourglass-black leading-tight">
          Where automation pays back fastest.
        </h2>
        <p className="mt-4 text-[16px] text-hourglass-body leading-relaxed max-w-prose">
          The chart ranks every workflow by its weighted automation score. Bars are coloured by
          feasibility tier; the top-five highest-impact opportunities are detailed below.
        </p>
      </div>

      <Card>
        <CardBody className="px-4 md:px-8 py-8">
          <div className="flex items-center gap-4 mb-6 flex-wrap text-[12px]">
            <LegendDot color={FEASIBILITY_COLOR.easy} label="Quick win" />
            <LegendDot color={FEASIBILITY_COLOR.moderate} label="Moderate" />
            <LegendDot color={FEASIBILITY_COLOR.complex} label="Complex" />
          </div>

          {data.length === 0 ? (
            <p className="text-hourglass-muted text-center py-12">
              No workflows to chart yet.
            </p>
          ) : (
            <div style={{ width: '100%', height: chartHeight }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data}
                  layout="vertical"
                  margin={{ top: 8, right: 32, left: 0, bottom: 0 }}
                  barCategoryGap={8}
                >
                  <CartesianGrid horizontal={false} stroke="#EFEFEF" strokeDasharray="2 4" />
                  <XAxis
                    type="number"
                    domain={[0, 10]}
                    tick={{ fontSize: 11, fill: '#6B7280' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    dataKey="name"
                    type="category"
                    tick={{ fontSize: 12, fill: '#1A1A1A' }}
                    axisLine={false}
                    tickLine={false}
                    width={210}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(61, 155, 127, 0.06)' }}
                    content={<ChartTooltip />}
                  />
                  <Bar dataKey="score" radius={[0, 6, 6, 0]} barSize={18}>
                    {data.map((d, i) => (
                      <Cell key={i} fill={FEASIBILITY_COLOR[d.feasibility]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardBody>
      </Card>

      <div className="mt-12">
        <h3 className="font-serif text-[26px] text-hourglass-black leading-tight mb-6">
          Top recommendations
        </h3>

        {report.top_recommendations.length === 0 ? (
          <Card tone="subtle">
            <CardBody className="text-center py-10">
              <p className="text-hourglass-muted">No recommendations generated.</p>
            </CardBody>
          </Card>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {report.top_recommendations.map((rec, idx) => (
              <Card key={rec.workflow_id} className="flex flex-col h-full">
                <CardBody className="p-6 md:p-7">
                  <div className="flex items-start justify-between gap-4 mb-4">
                    <div className="flex items-baseline gap-3">
                      <span className="font-mono text-[28px] text-hourglass-green/70 tabular-nums leading-none">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <h4 className="font-serif text-[22px] leading-snug text-hourglass-black">
                        {rec.title}
                      </h4>
                    </div>
                    <Badge tone={FEASIBILITY_TONE[rec.implementation_difficulty]}>
                      {FEASIBILITY_LABEL[rec.implementation_difficulty]}
                    </Badge>
                  </div>

                  <p className="text-[12px] uppercase tracking-wider text-hourglass-muted mb-1.5">
                    Current process
                  </p>
                  <p className="font-serif italic text-[14.5px] text-hourglass-body leading-relaxed mb-4">
                    {rec.current_process}
                  </p>

                  <p className="text-[12px] uppercase tracking-wider text-hourglass-muted mb-1.5">
                    Proposed automation
                  </p>
                  <p className="text-[14.5px] text-hourglass-body leading-relaxed">
                    {rec.proposed_automation}
                  </p>

                  <div className="mt-5 grid grid-cols-3 gap-2">
                    <Stat
                      value={formatHours(rec.weekly_hours_saved)}
                      label="hrs/week"
                    />
                    <Stat
                      value={formatCurrency(rec.annual_savings, { compact: true })}
                      label="annual"
                    />
                    <Stat
                      value={`${rec.roi_percentage}%`}
                      label="first-year ROI"
                    />
                  </div>

                  <div className="mt-5 flex items-center justify-end border-t border-hourglass-border-soft pt-4">
                    <button
                      type="button"
                      onClick={() =>
                        setOpenPlan({
                          workflowId: rec.workflow_id,
                          workflowName:
                            workflowNameById.get(rec.workflow_id) ?? rec.title,
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-pill bg-hourglass-green px-4 py-2 text-[12.5px] font-medium text-white shadow-green-glow transition-all duration-200 hover:bg-hourglass-green-hover hover:-translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hourglass-green/40 focus-visible:ring-offset-2 focus-visible:ring-offset-white print:hidden"
                    >
                      <Sparkles className="h-3 w-3" strokeWidth={2.4} />
                      Build this
                    </button>
                  </div>
                </CardBody>
              </Card>
            ))}
          </div>
        )}
      </div>

      {openPlan && (
        <BuildThisModal
          auditId={auditId}
          workflowId={openPlan.workflowId}
          workflowName={openPlan.workflowName}
          isOpen={openPlan !== null}
          onClose={() => setOpenPlan(null)}
        />
      )}
    </section>
  );
}

interface TooltipPayloadItem {
  payload?: {
    fullName?: string;
    score?: number;
    weeklyHours?: number;
    annualSavings?: number;
    feasibility?: AutomationFeasibility;
  };
}

function ChartTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
}) {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0]?.payload;
  if (!item) return null;
  const feas = item.feasibility ?? 'moderate';
  return (
    <div className="rounded-lg bg-white border border-hourglass-border shadow-card-hover px-4 py-3 max-w-[260px]">
      <p className="font-serif text-[15px] text-hourglass-black leading-snug mb-2">
        {item.fullName}
      </p>
      <div className="space-y-1 text-[12px] text-hourglass-body">
        <div className="flex justify-between gap-4">
          <span className="text-hourglass-muted">Score</span>
          <span className="font-mono tabular-nums text-hourglass-black">
            {item.score?.toFixed(1)} / 10
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-hourglass-muted">Hours / week</span>
          <span className="font-mono tabular-nums text-hourglass-black">
            {formatHours(item.weeklyHours ?? 0)}
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-hourglass-muted">Annual savings</span>
          <span className="font-mono tabular-nums text-hourglass-black">
            {formatCurrency(item.annualSavings ?? 0, { compact: true })}
          </span>
        </div>
        <div className="flex justify-between gap-4 pt-1 border-t border-hourglass-border-soft mt-2">
          <span className="text-hourglass-muted">Feasibility</span>
          <span
            style={{ color: FEASIBILITY_COLOR[feas] }}
            className="font-medium"
          >
            {FEASIBILITY_LABEL[feas]}
          </span>
        </div>
      </div>
    </div>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-lg bg-hourglass-bg border border-hourglass-border-soft px-3 py-2.5 text-center">
      <p className="font-mono tabular-nums text-[16px] text-hourglass-black font-medium">{value}</p>
      <p className="text-[10.5px] uppercase tracking-wider text-hourglass-muted mt-0.5">{label}</p>
    </div>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: color }} />
      <span className="text-hourglass-body">{label}</span>
    </div>
  );
}

function shortName(name: string): string {
  if (name.length <= 38) return name;
  return name.slice(0, 36).trimEnd() + '…';
}
