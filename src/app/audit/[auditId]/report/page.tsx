import { notFound } from 'next/navigation';
import { AuditNav } from '@/components/audit/AuditNav';
import { ReportHeader } from '@/components/report/ReportHeader';
import { ExecutiveSummary } from '@/components/report/ExecutiveSummary';
import { TeamInterviewSummary } from '@/components/report/TeamInterviewSummary';
import { WorkflowInventory } from '@/components/report/WorkflowInventory';
import { PatternAnalysis } from '@/components/report/PatternAnalysis';
import { AutomationScorecard } from '@/components/report/AutomationScorecard';
import { ROIDashboard } from '@/components/report/ROIDashboard';
import { ImplementationRoadmap } from '@/components/report/ImplementationRoadmap';
import { MethodologyNote } from '@/components/report/MethodologyNote';
import { getAuditWithMembers } from '@/lib/store';
import { runFullAnalysis } from '@/lib/audit-pipeline';

export const dynamic = 'force-dynamic';

export default async function AuditReportPage({
  params,
}: {
  params: Promise<{ auditId: string }>;
}) {
  const { auditId } = await params;

  let audit = await getAuditWithMembers(auditId);
  if (!audit) {
    notFound();
  }

  // First-view: kick off the pipeline if no report exists yet.
  if (!audit.report) {
    try {
      await runFullAnalysis(auditId);
    } catch (err) {
      console.error('[report/page] runFullAnalysis failed:', err);
    }
    audit = await getAuditWithMembers(auditId);
    if (!audit) notFound();
  }

  if (!audit.report) {
    return (
      <div className="min-h-screen crosshatch-bg">
        <AuditNav
          auditId={audit.id}
          companyName={audit.company_name}
          status={audit.status}
          currentSection="report"
        />
        <main className="container-content py-section text-center">
          <h1 className="font-serif text-display-md text-hourglass-black mb-4">
            Report not yet available
          </h1>
          <p className="text-hourglass-body max-w-prose mx-auto">
            We could not generate a report from the available interview data. Once at least one
            interview is complete, the report will compile automatically.
          </p>
        </main>
      </div>
    );
  }

  const report = audit.report;

  return (
    <div className="min-h-screen crosshatch-bg">
      <AuditNav
        auditId={audit.id}
        companyName={audit.company_name}
        status={audit.status}
        currentSection="report"
      />
      <main className="pb-12">
        <ReportHeader audit={audit} report={report} />
        <ExecutiveSummary audit={audit} report={report} />
        <TeamInterviewSummary audit={audit} members={audit.team_members} />
        <WorkflowInventory workflows={audit.workflows} />
        <PatternAnalysis patterns={audit.patterns} />
        <AutomationScorecard
          report={report}
          workflows={audit.workflows}
          auditId={audit.id}
        />
        <ROIDashboard report={report} workflows={audit.workflows} />
        <ImplementationRoadmap report={report} workflows={audit.workflows} />
        <MethodologyNote audit={audit} report={report} />
      </main>
    </div>
  );
}
