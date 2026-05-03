import {
  AlertCircle,
  MessageSquareWarning,
  Network,
  Sparkles,
  Users,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import { Card, CardBody } from '@/components/ui/Card';
import { Badge, type BadgeTone } from '@/components/ui/Badge';
import { cn, getInitials } from '@/lib/utils';
import type { Pattern, PatternType, Severity } from '@/types';

export interface PatternInsightsProps {
  patterns: Pattern[];
}

const PATTERN_ICON: Record<PatternType, LucideIcon> = {
  shared_pain_point: AlertCircle,
  data_handoff: Network,
  duplicate_effort: Users,
  tool_gap: Wrench,
  communication_bottleneck: MessageSquareWarning,
};

const PATTERN_LABEL: Record<PatternType, string> = {
  shared_pain_point: 'Shared pain point',
  data_handoff: 'Data handoff',
  duplicate_effort: 'Duplicate effort',
  tool_gap: 'Tool gap',
  communication_bottleneck: 'Communication',
};

const SEVERITY_TONE: Record<Severity, BadgeTone> = {
  high: 'red',
  medium: 'amber',
  low: 'green',
};

const SEVERITY_LABEL: Record<Severity, string> = {
  high: 'High',
  medium: 'Medium',
  low: 'Low',
};

export function PatternInsights({ patterns }: PatternInsightsProps) {
  // Order: high severity first, then medium, then low.
  const severityOrder: Record<Severity, number> = { high: 0, medium: 1, low: 2 };
  const ordered = [...patterns].sort(
    (a, b) => severityOrder[a.severity] - severityOrder[b.severity]
  );

  return (
    <div className="space-y-5">
      <div>
        <p className="text-eyebrow uppercase text-hourglass-green">Emerging Patterns</p>
        <h3 className="mt-2 font-serif text-[26px] leading-tight text-hourglass-black">
          {patterns.length} {patterns.length === 1 ? 'pattern' : 'patterns'} detected
        </h3>
        <p className="mt-1 text-[13px] text-hourglass-muted">
          Cross-team insights surfaced from completed interviews
        </p>
      </div>

      {ordered.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {ordered.map((pattern) => (
            <PatternCard key={pattern.id} pattern={pattern} />
          ))}
        </div>
      )}
    </div>
  );
}

function PatternCard({ pattern }: { pattern: Pattern }) {
  const Icon = PATTERN_ICON[pattern.pattern_type];

  return (
    <Card className="transition-shadow duration-300 hover:shadow-card-hover">
      <CardBody className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-hourglass-green-light text-hourglass-green">
              <Icon className="h-3.5 w-3.5" strokeWidth={2.2} />
            </span>
            <Badge tone="outline">{PATTERN_LABEL[pattern.pattern_type]}</Badge>
          </div>
          <Badge tone={SEVERITY_TONE[pattern.severity]}>
            {SEVERITY_LABEL[pattern.severity]}
          </Badge>
        </div>

        <h4 className="font-serif text-[18px] leading-tight text-hourglass-black">
          {pattern.title}
        </h4>

        <p className="text-[13px] text-hourglass-body leading-relaxed line-clamp-3">
          {pattern.description}
        </p>

        {pattern.mentioned_by.length > 0 && (
          <div className="flex items-center gap-2.5 pt-1">
            <span className="text-[11px] uppercase tracking-[0.14em] text-hourglass-muted font-medium">
              Mentioned by
            </span>
            <div className="flex items-center">
              {pattern.mentioned_by.slice(0, 4).map((name, idx) => (
                <div
                  key={`${name}-${idx}`}
                  className={cn(
                    'h-7 w-7 rounded-full bg-hourglass-green-light text-hourglass-green',
                    'flex items-center justify-center text-[10px] font-semibold',
                    'ring-2 ring-white',
                    idx > 0 && '-ml-2'
                  )}
                  title={name}
                  aria-label={name}
                >
                  {getInitials(name)}
                </div>
              ))}
              {pattern.mentioned_by.length > 4 && (
                <div
                  className={cn(
                    'h-7 w-7 rounded-full bg-hourglass-bg text-hourglass-muted',
                    'flex items-center justify-center text-[10px] font-semibold',
                    'ring-2 ring-white -ml-2 border border-hourglass-border-soft'
                  )}
                >
                  +{pattern.mentioned_by.length - 4}
                </div>
              )}
            </div>
          </div>
        )}
      </CardBody>
    </Card>
  );
}

function EmptyState() {
  return (
    <Card tone="subtle" className="border-dashed">
      <CardBody className="flex flex-col items-center text-center py-10 gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-hourglass-muted border border-hourglass-border-soft">
          <Sparkles className="h-4 w-4" strokeWidth={2} />
        </span>
        <p className="text-[13px] text-hourglass-muted max-w-[220px]">
          Patterns will appear here as interviews complete
        </p>
      </CardBody>
    </Card>
  );
}
