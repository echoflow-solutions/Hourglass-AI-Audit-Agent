import { Clock, Sparkles, TrendingUp } from 'lucide-react';
import { Card, CardBody } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { cn, formatCurrency, formatHours } from '@/lib/utils';
import type { AuditReport, RoadmapPhase, Workflow } from '@/types';

export interface ImplementationRoadmapProps {
  report: AuditReport;
  workflows: Workflow[];
}

export function ImplementationRoadmap({ report, workflows }: ImplementationRoadmapProps) {
  const workflowMap = new Map(workflows.map((w) => [w.id, w]));

  return (
    <section className="container-content py-12 md:py-20">
      <div className="max-w-3xl mb-10">
        <div className="eyebrow mb-5">Implementation Roadmap</div>
        <h2 className="font-serif text-display-md text-hourglass-black leading-tight">
          From hours wasted to hours saved, in three phases.
        </h2>
        <p className="mt-4 text-[16px] text-hourglass-body leading-relaxed max-w-prose">
          Phase one is designed to be live within four weeks and to fund the rest of the roadmap.
          Phases two and three compound on the foundations.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {report.implementation_roadmap.map((phase) => (
          <PhaseCard key={phase.phase} phase={phase} workflowMap={workflowMap} />
        ))}
      </div>
    </section>
  );
}

function PhaseCard({
  phase,
  workflowMap,
}: {
  phase: RoadmapPhase;
  workflowMap: Map<string, Workflow>;
}) {
  const isPhaseOne = phase.phase === 1;
  const workflows = phase.workflow_ids
    .map((id) => workflowMap.get(id))
    .filter((w): w is Workflow => Boolean(w));

  return (
    <Card
      tone={isPhaseOne ? 'green' : 'default'}
      className={cn(
        'flex flex-col h-full',
        isPhaseOne && 'border-hourglass-green/40 shadow-green-glow'
      )}
    >
      <CardBody className="p-6 md:p-8 flex flex-col h-full">
        <div className="flex items-start justify-between mb-5">
          <span
            className={cn(
              'font-mono tabular-nums text-5xl md:text-6xl leading-none font-medium',
              isPhaseOne ? 'text-hourglass-green' : 'text-hourglass-black/15'
            )}
          >
            {String(phase.phase).padStart(2, '0')}
          </span>
          {isPhaseOne ? (
            <Badge tone="green" icon={<Sparkles className="h-3 w-3" strokeWidth={2.2} />}>
              Phase 1
            </Badge>
          ) : null}
        </div>

        <h3 className="font-serif text-[26px] leading-tight text-hourglass-black mb-2">
          {phase.title}
        </h3>
        <p className="text-[12px] uppercase tracking-wider text-hourglass-muted mb-4">
          {phase.timeline}
        </p>

        <p className="text-[14.5px] text-hourglass-body leading-relaxed mb-6">
          {phase.description}
        </p>

        {workflows.length > 0 ? (
          <div className="mb-6">
            <p className="text-eyebrow uppercase text-hourglass-muted mb-2">Workflows</p>
            <ul className="space-y-1.5">
              {workflows.map((w) => (
                <li
                  key={w.id}
                  className="text-[13.5px] text-hourglass-black leading-snug flex gap-2"
                >
                  <span
                    className={cn(
                      'mt-1.5 inline-block h-1 w-1 rounded-full flex-shrink-0',
                      isPhaseOne ? 'bg-hourglass-green' : 'bg-hourglass-muted'
                    )}
                  />
                  <span>{w.name}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="text-[13px] text-hourglass-muted italic mb-6">
            No workflows in this phase.
          </p>
        )}

        <div className="mt-auto pt-5 border-t border-hourglass-border-soft grid grid-cols-2 gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-hourglass-muted text-[10.5px] uppercase tracking-wider mb-0.5">
              <Clock className="h-3 w-3" strokeWidth={2.2} />
              Hours / week
            </div>
            <p className="font-mono tabular-nums text-[18px] text-hourglass-black font-medium">
              {formatHours(phase.estimated_hours_saved_weekly)}
            </p>
          </div>
          <div>
            <div className="flex items-center gap-1.5 text-hourglass-muted text-[10.5px] uppercase tracking-wider mb-0.5">
              <TrendingUp className="h-3 w-3" strokeWidth={2.2} />
              Annual savings
            </div>
            <p className="font-mono tabular-nums text-[18px] text-hourglass-black font-medium">
              {formatCurrency(phase.estimated_annual_savings, { compact: true })}
            </p>
          </div>
        </div>
      </CardBody>
    </Card>
  );
}
