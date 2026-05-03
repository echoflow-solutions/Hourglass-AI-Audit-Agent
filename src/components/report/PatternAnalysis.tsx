import {
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  CopyMinus,
  MessagesSquare,
  Network,
  Quote,
} from 'lucide-react';
import { Card, CardBody, CardFooter, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { cn, getInitials } from '@/lib/utils';
import type { Pattern, PatternType, Severity } from '@/types';

export interface PatternAnalysisProps {
  patterns: Pattern[];
}

const PATTERN_META: Record<
  PatternType,
  { label: string; icon: React.ComponentType<{ className?: string; strokeWidth?: number }>; tone: 'gray' | 'amber' | 'purple' | 'green' }
> = {
  shared_pain_point: { label: 'Shared pain', icon: AlertTriangle, tone: 'amber' },
  data_handoff: { label: 'Data handoff', icon: ArrowLeftRight, tone: 'purple' },
  duplicate_effort: { label: 'Duplicate effort', icon: CopyMinus, tone: 'gray' },
  tool_gap: { label: 'Tool gap', icon: Network, tone: 'gray' },
  communication_bottleneck: { label: 'Comms bottleneck', icon: MessagesSquare, tone: 'amber' },
};

const SEVERITY_TONE: Record<Severity, 'red' | 'amber' | 'green'> = {
  high: 'red',
  medium: 'amber',
  low: 'green',
};

export function PatternAnalysis({ patterns }: PatternAnalysisProps) {
  return (
    <section className="container-content py-12 md:py-20">
      <div className="max-w-3xl mb-10">
        <div className="eyebrow mb-5">Cross-Team Patterns</div>
        <h2 className="font-serif text-display-md text-hourglass-black leading-tight">
          What we&rsquo;re seeing across the team.
        </h2>
        <p className="mt-4 text-[16px] text-hourglass-body leading-relaxed max-w-prose">
          Single-workflow problems are easy to solve. Patterns that show up across multiple people
          are where the structural risk lives. Each card below was triangulated from at least two
          interviews.
        </p>
      </div>

      {patterns.length === 0 ? (
        <Card tone="subtle">
          <CardBody className="text-center py-12">
            <p className="text-hourglass-muted">
              Patterns will appear here once at least two interviews are complete.
            </p>
          </CardBody>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {patterns
            .slice()
            .sort((a, b) => severityRank(a.severity) - severityRank(b.severity))
            .map((pattern) => (
              <PatternCard key={pattern.id} pattern={pattern} />
            ))}
        </div>
      )}
    </section>
  );
}

function PatternCard({ pattern }: { pattern: Pattern }) {
  const meta = PATTERN_META[pattern.pattern_type] ?? PATTERN_META.shared_pain_point;
  const Icon = meta.icon;
  return (
    <Card className="flex flex-col h-full">
      <CardHeader className="px-6 pt-6 pb-2">
        <div className="flex items-start justify-between gap-3">
          <Badge tone={meta.tone} icon={<Icon className="h-3 w-3" strokeWidth={2.1} />}>
            {meta.label}
          </Badge>
          <Badge tone={SEVERITY_TONE[pattern.severity]}>
            <span
              className={cn(
                'inline-block h-1.5 w-1.5 rounded-full',
                pattern.severity === 'high' && 'bg-red-500',
                pattern.severity === 'medium' && 'bg-amber-500',
                pattern.severity === 'low' && 'bg-hourglass-green'
              )}
            />
            {pattern.severity.toUpperCase()}
          </Badge>
        </div>
        <h4 className="mt-4 font-serif text-[22px] leading-snug text-hourglass-black">
          {pattern.title}
        </h4>
      </CardHeader>

      <CardBody className="px-6 pt-2 pb-4 flex-1">
        <p className="text-[14.5px] text-hourglass-body leading-relaxed">{pattern.description}</p>

        {pattern.mentioned_by.length > 0 ? (
          <div className="mt-5 flex items-center gap-3">
            <div className="flex -space-x-2">
              {pattern.mentioned_by.slice(0, 4).map((name) => (
                <span
                  key={name}
                  title={name}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-hourglass-green-light text-hourglass-green text-[10.5px] font-medium"
                >
                  {getInitials(name)}
                </span>
              ))}
            </div>
            <span className="text-[12px] text-hourglass-muted">
              Mentioned by {pattern.mentioned_by.join(', ')}
            </span>
          </div>
        ) : null}

        {pattern.evidence ? (
          <blockquote className="mt-5 rounded-lg bg-hourglass-bg border border-hourglass-border-soft px-4 py-3">
            <Quote className="h-3.5 w-3.5 text-hourglass-muted mb-1.5" strokeWidth={2} />
            <p className="font-serif italic text-[14px] text-hourglass-body leading-snug">
              {pattern.evidence}
            </p>
          </blockquote>
        ) : null}
      </CardBody>

      <CardFooter className="px-6 py-4 flex items-start gap-2.5 bg-hourglass-green-light/40">
        <CheckCircle2
          className="h-4 w-4 text-hourglass-green mt-0.5 flex-shrink-0"
          strokeWidth={2.1}
        />
        <p className="text-[13px] text-hourglass-green leading-relaxed">
          {pattern.automation_opportunity}
        </p>
      </CardFooter>
    </Card>
  );
}

function severityRank(severity: Severity): number {
  if (severity === 'high') return 0;
  if (severity === 'medium') return 1;
  return 2;
}
