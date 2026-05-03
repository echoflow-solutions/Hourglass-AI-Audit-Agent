import { Card, CardBody } from '@/components/ui/Card';
import { StatCounter } from '@/components/ui/StatCounter';
import type { AuditReport, AuditWithMembers } from '@/types';

export interface ExecutiveSummaryProps {
  audit: AuditWithMembers;
  report: AuditReport;
}

export function ExecutiveSummary({ report }: ExecutiveSummaryProps) {
  const paragraphs = (report.executive_summary ?? '')
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <section className="container-content py-12 md:py-20">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
        <div className="lg:col-span-7">
          <div className="eyebrow mb-6">Executive Summary</div>
          <h2 className="font-serif text-display-md text-hourglass-black mb-8 leading-tight">
            What we found.
          </h2>
          <div className="prose-body space-y-5 max-w-prose">
            {paragraphs.length > 0 ? (
              paragraphs.map((p, i) => (
                <p key={i} className="text-hourglass-body leading-[1.75] text-[16px] md:text-[17px]">
                  {p}
                </p>
              ))
            ) : (
              <p className="text-hourglass-muted">No summary available.</p>
            )}
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="grid grid-cols-2 gap-3 md:gap-4">
            <Card tone="green">
              <CardBody className="px-5 py-6">
                <StatCounter
                  value={report.total_estimated_weekly_hours}
                  decimals={0}
                  size="md"
                  label="weekly hours identified"
                />
              </CardBody>
            </Card>

            <Card>
              <CardBody className="px-5 py-6">
                <StatCounter
                  value={report.total_estimated_annual_savings}
                  size="md"
                  formatAs="currency-compact"
                  label="in annual savings"
                />
              </CardBody>
            </Card>

            <Card>
              <CardBody className="px-5 py-6">
                <StatCounter
                  value={report.total_workflows_identified}
                  size="md"
                  label="automatable workflows"
                />
              </CardBody>
            </Card>

            <Card tone="subtle">
              <CardBody className="px-5 py-6">
                <StatCounter
                  value={report.total_patterns_detected}
                  size="md"
                  label="patterns detected"
                />
              </CardBody>
            </Card>
          </div>
        </div>
      </div>
    </section>
  );
}
