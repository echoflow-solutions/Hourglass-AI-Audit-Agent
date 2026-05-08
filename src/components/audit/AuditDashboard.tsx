import Link from 'next/link';
import { RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { InterviewProgress } from '@/components/audit/InterviewProgress';
import { TeamMemberCard } from '@/components/audit/TeamMemberCard';
import { PatternInsights } from '@/components/audit/PatternInsights';
import { WorkflowPreview } from '@/components/audit/WorkflowPreview';
import { LivePip } from '@/components/audit/LivePip';
import { AuditMenuRedirect } from '@/components/audit/AuditMenuRedirect';
import { DashboardInsights } from '@/components/audit/DashboardInsights';
import { GenerateReportButton } from '@/components/audit/GenerateReportButton';
import { formatRelativeTime } from '@/lib/utils';
import { DEMO_AUDIT_ID } from '@/data/demo-data';
import type { AuditWithMembers } from '@/types';

export interface AuditDashboardLiveStatus {
  isLive: boolean;
  lastUpdate: number | null;
}

export interface AuditDashboardProps {
  audit: AuditWithMembers;
  liveStatus?: AuditDashboardLiveStatus;
}

const TEAM_SIZE_LABEL: Record<string, string> = {
  '1-5': '1-5 people',
  '6-20': '6-20 people',
  '21-50': '21-50 people',
  '50+': '50+ people',
};

export function AuditDashboard({ audit, liveStatus }: AuditDashboardProps) {
  const isDemo = audit.id === DEMO_AUDIT_ID;
  const completedCount = audit.team_members.filter(
    (m) => m.interview_status === 'completed'
  ).length;
  const reportReady = completedCount >= 2;
  const totalCount = audit.team_members.length;

  const metadataParts = [
    audit.industry,
    audit.team_size ? TEAM_SIZE_LABEL[audit.team_size] ?? audit.team_size : null,
    audit.created_at ? `Started ${formatRelativeTime(audit.created_at)}` : null,
  ].filter(Boolean) as string[];

  return (
    <div className="space-y-10">
      {/* Header strip */}
      <header className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <p className="text-eyebrow uppercase text-hourglass-green">
              {isDemo ? 'Demo audit' : 'Live audit'}
            </p>
            {isDemo ? (
              <Badge tone="green" className="text-[10px] uppercase tracking-[0.14em]">
                Sample data
              </Badge>
            ) : (
              <Badge tone="outline" className="font-mono text-[10px] tracking-[0.1em]">
                {audit.id.slice(0, 8)}
              </Badge>
            )}
            {liveStatus?.isLive && (
              <LivePip
                isLive={liveStatus.isLive}
                lastUpdate={liveStatus.lastUpdate}
              />
            )}
          </div>
          <h1 className="font-serif text-display-md text-hourglass-black leading-[1.05]">
            {audit.company_name}
          </h1>
          {metadataParts.length > 0 && (
            <p className="text-[14px] text-hourglass-muted">
              {metadataParts.join(' · ')}
            </p>
          )}
          {audit.company_description && (
            <p className="max-w-[640px] text-[14px] text-hourglass-body leading-relaxed">
              {audit.company_description}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isDemo && (
            <Link href="/demo?reset=1">
              <Button
                variant="secondary"
                size="sm"
                leadingIcon={<RotateCcw className="h-3.5 w-3.5" />}
              >
                Reset demo
              </Button>
            </Link>
          )}
          {!isDemo && (
            <Link href="/audit/new">
              <Button variant="secondary" size="sm">
                New audit
              </Button>
            </Link>
          )}
          <GenerateReportButton
            reportReady={reportReady}
            auditId={audit.id}
            totalCount={totalCount}
            completedCount={completedCount}
          />
          {/* Note: when the report already exists (re-visit), the overlay
              still pops on click but the navigation resolves in <1s, so the
              animation just briefly previews and exits. That's fine — the
              perceived UX is "looks like it's freshening" rather than a
              dead click. */}
          {!isDemo && (
            <AuditMenuRedirect
              auditId={audit.id}
              currentName={audit.company_name}
              variant="solid"
              redirectTo="/audits"
            />
          )}
        </div>
      </header>

      {/* Progress */}
      <InterviewProgress members={audit.team_members} />

      {/* Team members — full width, balanced grid */}
      <section className="space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-eyebrow uppercase text-hourglass-green">Team Members</p>
            <h3 className="mt-2 font-serif text-[26px] leading-tight text-hourglass-black">
              {totalCount} {totalCount === 1 ? 'interview' : 'interviews'} in this audit
            </h3>
          </div>
        </div>
        {audit.team_members.length === 0 ? (
          <div className="rounded-card border border-dashed border-hourglass-border bg-hourglass-bg/40 px-6 py-10 text-center">
            <p className="text-[14px] text-hourglass-muted">
              No team members added yet.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {audit.team_members.map((member) => (
              <TeamMemberCard
                key={member.id}
                member={member}
                auditId={audit.id}
              />
            ))}
          </div>
        )}
      </section>

      {/* Insights row — Cost-of-inaction live counter + cross-audit benchmarks.
          Hides itself when no workflows have been surfaced yet. */}
      <DashboardInsights
        audit={audit}
        workflows={audit.workflows}
        patterns={audit.patterns}
      />

      {/* Patterns — full width, multi-column grid */}
      <PatternInsights patterns={audit.patterns} />

      {/* Workflows */}
      <section className="space-y-5">
        <div>
          <p className="text-eyebrow uppercase text-hourglass-green">Workflows extracted</p>
          <h3 className="mt-2 font-serif text-[26px] leading-tight text-hourglass-black">
            {audit.workflows.length}{' '}
            {audit.workflows.length === 1 ? 'workflow' : 'workflows'} surfaced so far
          </h3>
        </div>
        <WorkflowPreview workflows={audit.workflows} />
      </section>
    </div>
  );
}
