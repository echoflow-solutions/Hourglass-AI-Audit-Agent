import { CostOfInactionCounter } from './CostOfInactionCounter';
import { BenchmarksWidget } from './BenchmarksWidget';
import type { Audit, Pattern, Workflow } from '@/types';

export interface DashboardInsightsProps {
  audit: Pick<Audit, 'industry' | 'team_size'>;
  workflows: Workflow[];
  /**
   * Patterns kept in the prop signature for future composition (e.g. insight
   * roll-ups). Not currently rendered, but Agent B may want to forward them.
   */
  patterns?: Pattern[];
}

/**
 * Two-column insight strip slotted between the team-members section and the
 * patterns section on the audit dashboard. Hidden when no workflows exist yet
 * because both children depend on workflow-derived metrics.
 */
export function DashboardInsights({
  audit,
  workflows,
}: DashboardInsightsProps) {
  if (workflows.length === 0) return null;

  const totalWeeklyHours = workflows.reduce(
    (acc, w) => acc + (w.estimated_weekly_hours ?? 0),
    0
  );
  const totalAnnualSavings = workflows.reduce(
    (acc, w) => acc + (w.estimated_annual_savings ?? 0),
    0
  );
  const avgScore =
    workflows.length === 0
      ? 0
      : workflows.reduce((acc, w) => acc + (w.automation_score ?? 0), 0) /
        workflows.length;

  return (
    <section className="grid gap-4 lg:grid-cols-2">
      <CostOfInactionCounter workflows={workflows} />
      <BenchmarksWidget
        industry={audit.industry}
        teamSize={audit.team_size}
        ourMetrics={{
          weekly_hours: totalWeeklyHours,
          annual_savings: totalAnnualSavings,
          workflows_count: workflows.length,
          avg_score: avgScore,
        }}
      />
    </section>
  );
}
