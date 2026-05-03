'use client';

import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Calendar, Coins, TrendingUp } from 'lucide-react';
import { Card, CardBody } from '@/components/ui/Card';
import { StatCounter } from '@/components/ui/StatCounter';
import { formatCurrency, formatNumber } from '@/lib/utils';
import type { AuditReport, AutomationFeasibility, Workflow } from '@/types';

export interface ROIDashboardProps {
  report: AuditReport;
  workflows: Workflow[];
}

// Tone-on-tone green palette for charts (no rainbow).
const GREEN_PALETTE = [
  '#3D9B7F',
  '#5BA992',
  '#79B7A6',
  '#9BC8BD',
  '#BCDAD3',
  '#D5E6E0',
];

const FEASIBILITY_COLOR: Record<AutomationFeasibility, string> = {
  easy: '#3D9B7F',
  moderate: '#79B7A6',
  complex: '#BCDAD3',
};

const FEASIBILITY_LABEL: Record<AutomationFeasibility, string> = {
  easy: 'Quick wins',
  moderate: 'Moderate',
  complex: 'Complex',
};

export function ROIDashboard({ report, workflows }: ROIDashboardProps) {
  const departmentData = useMemo(() => {
    const grouped = new Map<string, number>();
    for (const w of workflows) {
      const dept = w.department ?? 'Other';
      grouped.set(dept, (grouped.get(dept) ?? 0) + (w.estimated_annual_savings ?? 0));
    }
    return Array.from(grouped.entries())
      .map(([department, value]) => ({ department, value }))
      .sort((a, b) => b.value - a.value);
  }, [workflows]);

  const feasibilityData = useMemo(() => {
    const tiers: AutomationFeasibility[] = ['easy', 'moderate', 'complex'];
    return tiers.map((tier) => {
      const ws = workflows.filter((w) => w.automation_feasibility === tier);
      return {
        tier,
        label: FEASIBILITY_LABEL[tier],
        savings: ws.reduce((sum, w) => sum + (w.estimated_annual_savings ?? 0), 0),
        weeklyHours: ws.reduce((sum, w) => sum + (w.estimated_weekly_hours ?? 0), 0),
      };
    });
  }, [workflows]);

  const totalImplementation = useMemo(
    () =>
      workflows.reduce((sum, w) => sum + (w.estimated_implementation_cost ?? 0), 0),
    [workflows]
  );

  const monthlySavings = report.total_estimated_annual_savings / 12;
  const paybackMonths =
    monthlySavings > 0
      ? Math.max(0.5, Math.round((totalImplementation / monthlySavings) * 10) / 10)
      : 0;

  const netRoi =
    totalImplementation > 0
      ? Math.round(
          ((report.total_estimated_annual_savings - totalImplementation) / totalImplementation) *
            100
        )
      : 0;

  return (
    <section className="container-content py-12 md:py-20">
      <div className="max-w-3xl mb-10">
        <div className="eyebrow mb-5">ROI Dashboard</div>
        <h2 className="font-serif text-display-md text-hourglass-black leading-tight">
          What this saves the team.
        </h2>
        <p className="mt-4 text-[16px] text-hourglass-body leading-relaxed max-w-prose">
          Annual savings represent fully-loaded labour cost recovered. Implementation cost is a
          rough mid-range estimate; the payback figure shows how many months until cumulative
          savings cover that investment.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Big primary stat */}
        <Card tone="green" className="lg:col-span-5">
          <CardBody className="p-8 md:p-10 h-full flex flex-col justify-between">
            <div>
              <div className="eyebrow mb-3">Total annual savings</div>
              <StatCounter
                value={report.total_estimated_annual_savings}
                size="xl"
                format={(v) => formatCurrency(v, { compact: true })}
              />
              <p className="mt-4 text-[14px] text-hourglass-body leading-relaxed max-w-md">
                Across {report.total_workflows_identified} workflows, fully-loaded labour cost
                recoverable inside year one.
              </p>
            </div>

            <div className="mt-8 grid grid-cols-2 gap-3">
              <SmallStat
                icon={<TrendingUp className="h-3.5 w-3.5" strokeWidth={2.1} />}
                label="Net first-year ROI"
                value={`${netRoi}%`}
              />
              <SmallStat
                icon={<Coins className="h-3.5 w-3.5" strokeWidth={2.1} />}
                label="Implementation cost"
                value={formatCurrency(totalImplementation, { compact: true })}
              />
            </div>
          </CardBody>
        </Card>

        {/* Department donut */}
        <Card className="lg:col-span-7">
          <CardBody className="p-6 md:p-8">
            <div className="eyebrow mb-3">Savings by department</div>
            <p className="text-[13px] text-hourglass-muted mb-5">
              Where the recoverable hours are concentrated.
            </p>

            {departmentData.length === 0 ? (
              <p className="text-hourglass-muted text-center py-10">No data.</p>
            ) : (
              <div className="flex flex-col md:flex-row items-center gap-6">
                <div className="w-full md:w-1/2 h-[220px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={departmentData}
                        dataKey="value"
                        nameKey="department"
                        innerRadius={60}
                        outerRadius={92}
                        paddingAngle={2}
                        stroke="#FAFAFA"
                        strokeWidth={2}
                      >
                        {departmentData.map((_, i) => (
                          <Cell key={i} fill={GREEN_PALETTE[i % GREEN_PALETTE.length]} />
                        ))}
                      </Pie>
                      <Tooltip content={<DepartmentTooltip />} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <ul className="w-full md:w-1/2 space-y-2.5">
                  {departmentData.map((d, i) => {
                    const pct = report.total_estimated_annual_savings
                      ? Math.round((d.value / report.total_estimated_annual_savings) * 100)
                      : 0;
                    return (
                      <li key={d.department} className="flex items-center gap-3 text-[14px]">
                        <span
                          className="inline-block h-2.5 w-2.5 rounded-sm flex-shrink-0"
                          style={{ backgroundColor: GREEN_PALETTE[i % GREEN_PALETTE.length] }}
                        />
                        <span className="flex-1 text-hourglass-body truncate">{d.department}</span>
                        <span className="font-mono tabular-nums text-hourglass-black text-[13px]">
                          {formatCurrency(d.value, { compact: true })}
                        </span>
                        <span className="font-mono tabular-nums text-hourglass-muted text-[12px] w-10 text-right">
                          {pct}%
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </CardBody>
        </Card>

        {/* Feasibility tier */}
        <Card className="lg:col-span-7">
          <CardBody className="p-6 md:p-8">
            <div className="eyebrow mb-3">Savings by feasibility tier</div>
            <p className="text-[13px] text-hourglass-muted mb-5">
              How impact distributes across the three implementation phases.
            </p>

            <div className="h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={feasibilityData} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                  <CartesianGrid vertical={false} strokeDasharray="2 4" stroke="#EFEFEF" />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 12, fill: '#4A4A4A' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#6B7280' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => formatCurrency(Number(v), { compact: true })}
                  />
                  <Tooltip content={<FeasibilityTooltip />} cursor={{ fill: 'rgba(61,155,127,0.06)' }} />
                  <Bar dataKey="savings" radius={[8, 8, 0, 0]} barSize={56}>
                    {feasibilityData.map((d, i) => (
                      <Cell key={i} fill={FEASIBILITY_COLOR[d.tier]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardBody>
        </Card>

        {/* Payback */}
        <Card tone="subtle" className="lg:col-span-5">
          <CardBody className="p-8 md:p-10 h-full flex flex-col justify-between">
            <div>
              <div className="eyebrow mb-3 flex items-center gap-2">
                <Calendar className="h-3.5 w-3.5" strokeWidth={2.2} />
                Payback period
              </div>
              <div className="flex items-baseline gap-3">
                <span className="font-mono text-5xl md:text-6xl text-hourglass-black tabular-nums leading-none font-medium">
                  {paybackMonths}
                </span>
                <span className="text-[16px] text-hourglass-muted">months</span>
              </div>
              <p className="mt-4 text-[14px] text-hourglass-body leading-relaxed max-w-md">
                Time required for cumulative savings to cover the
                {' '}
                <span className="font-mono text-hourglass-black">
                  {formatCurrency(totalImplementation, { compact: true })}
                </span>
                {' '}
                projected implementation investment, at current run-rate.
              </p>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3">
              <SmallStat
                label="Monthly savings"
                value={formatCurrency(monthlySavings, { compact: true })}
              />
              <SmallStat
                label="Hours / year"
                value={formatNumber(Math.round(report.total_estimated_weekly_hours * 48))}
              />
            </div>
          </CardBody>
        </Card>
      </div>
    </section>
  );
}

function SmallStat({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon?: React.ReactNode;
}) {
  return (
    <div className="rounded-lg bg-white/70 border border-hourglass-border-soft px-3 py-2.5">
      <div className="flex items-center gap-1.5 text-hourglass-muted text-[10.5px] uppercase tracking-wider mb-0.5">
        {icon}
        <span>{label}</span>
      </div>
      <p className="font-mono tabular-nums text-[16px] text-hourglass-black font-medium">{value}</p>
    </div>
  );
}

interface DepartmentTooltipProps {
  active?: boolean;
  payload?: Array<{ payload?: { department?: string; value?: number } }>;
}

function DepartmentTooltip({ active, payload }: DepartmentTooltipProps) {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0]?.payload;
  if (!item) return null;
  return (
    <div className="rounded-lg bg-white border border-hourglass-border shadow-card-hover px-3 py-2">
      <p className="text-[13px] font-medium text-hourglass-black">{item.department}</p>
      <p className="font-mono tabular-nums text-[13px] text-hourglass-green">
        {formatCurrency(item.value ?? 0)}
      </p>
    </div>
  );
}

interface FeasibilityTooltipProps {
  active?: boolean;
  payload?: Array<{ payload?: { label?: string; savings?: number; weeklyHours?: number } }>;
}

function FeasibilityTooltip({ active, payload }: FeasibilityTooltipProps) {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0]?.payload;
  if (!item) return null;
  return (
    <div className="rounded-lg bg-white border border-hourglass-border shadow-card-hover px-3 py-2">
      <p className="text-[13px] font-medium text-hourglass-black">{item.label}</p>
      <div className="text-[12px] text-hourglass-body space-y-0.5 mt-1">
        <p>
          Annual:{' '}
          <span className="font-mono text-hourglass-black">
            {formatCurrency(item.savings ?? 0, { compact: true })}
          </span>
        </p>
        <p>
          Weekly hours:{' '}
          <span className="font-mono text-hourglass-black">
            {(item.weeklyHours ?? 0).toFixed(1)}
          </span>
        </p>
      </div>
    </div>
  );
}
