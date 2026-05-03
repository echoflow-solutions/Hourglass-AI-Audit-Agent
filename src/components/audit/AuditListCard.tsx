import Link from 'next/link';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  Sparkles,
} from 'lucide-react';
import { Card, CardBody, CardFooter } from '@/components/ui/Card';
import { Badge, type BadgeTone } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { AuditMenu } from '@/components/audit/AuditMenu';
import { cn, formatRelativeTime } from '@/lib/utils';
import { DEMO_AUDIT_ID } from '@/data/demo-data';
import type { Audit, AuditStatus, TeamMember } from '@/types';

interface AuditListCardProps {
  audit: Audit;
  team: TeamMember[];
}

const STATUS_LABEL: Record<AuditStatus, string> = {
  setup: 'Setup',
  interviewing: 'Interviewing',
  analyzing: 'Analysing',
  complete: 'Complete',
};

const STATUS_TONE: Record<AuditStatus, BadgeTone> = {
  setup: 'gray',
  interviewing: 'amber',
  analyzing: 'purple',
  complete: 'green',
};

export function AuditListCard({ audit, team }: AuditListCardProps) {
  const isDemo = audit.id === DEMO_AUDIT_ID;
  const completed = team.filter((m) => m.interview_status === 'completed').length;
  const inProgress = team.filter((m) => m.interview_status === 'in_progress').length;
  const total = team.length;
  const progressPct = total === 0 ? 0 : Math.round((completed / total) * 100);

  return (
    <div className="group relative">
      <Link
        href={`/audit/${audit.id}`}
        className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hourglass-green/40 focus-visible:ring-offset-2 focus-visible:ring-offset-hourglass-bg rounded-card"
      >
        <Card interactive className="h-full flex flex-col">
        <CardBody className="flex flex-1 flex-col gap-4">
          {/* Top: identity + status */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-start gap-3">
              <span
                className={cn(
                  'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
                  isDemo
                    ? 'bg-hourglass-green text-white'
                    : 'bg-hourglass-green-light text-hourglass-green'
                )}
              >
                <Building2 className="h-4 w-4" strokeWidth={2} />
              </span>
              <div className="min-w-0 space-y-1">
                <h3 className="font-display text-[18px] font-semibold leading-tight tracking-tight text-hourglass-black">
                  {audit.company_name}
                </h3>
                {audit.industry && (
                  <p className="text-[12.5px] text-hourglass-muted">
                    {audit.industry}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-col items-end gap-1.5">
              <Badge tone={STATUS_TONE[audit.status]} size="sm">
                <span
                  className={cn(
                    'inline-block h-1.5 w-1.5 rounded-full',
                    audit.status === 'complete' && 'bg-hourglass-green',
                    audit.status === 'analyzing' &&
                      'bg-purple-500 animate-pulse-soft',
                    audit.status === 'interviewing' &&
                      'bg-amber-500 animate-pulse-soft',
                    audit.status === 'setup' && 'bg-gray-400'
                  )}
                />
                {STATUS_LABEL[audit.status]}
              </Badge>
              {isDemo && (
                <span className="inline-flex items-center gap-1 rounded-pill bg-hourglass-green-light px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-hourglass-green">
                  <Sparkles className="h-2.5 w-2.5" strokeWidth={2.4} />
                  Demo
                </span>
              )}
            </div>
          </div>

          {/* Description */}
          {audit.company_description && (
            <p className="text-[13px] leading-relaxed text-hourglass-body line-clamp-2">
              {audit.company_description}
            </p>
          )}

          {/* Progress */}
          <div className="space-y-2 pt-1">
            <div className="flex items-baseline justify-between text-[12px]">
              <span className="text-hourglass-body">Interview progress</span>
              <span className="font-mono tabular-nums text-hourglass-black">
                {completed} / {total}
              </span>
            </div>
            <ProgressBar
              value={progressPct}
              tone={progressPct === 100 ? 'green' : progressPct > 0 ? 'amber' : 'green'}
              size="sm"
            />
            {(inProgress > 0 || completed > 0) && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-[11px] text-hourglass-muted">
                {completed > 0 && (
                  <span className="inline-flex items-center gap-1">
                    <CheckCircle2
                      className="h-3 w-3 text-hourglass-green"
                      strokeWidth={2.4}
                    />
                    {completed} {completed === 1 ? 'completed' : 'completed'}
                  </span>
                )}
                {inProgress > 0 && (
                  <span className="inline-flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse-soft" />
                    {inProgress} in progress
                  </span>
                )}
              </div>
            )}
          </div>
        </CardBody>

        <CardFooter className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[12px] text-hourglass-muted">
            <Clock className="h-3 w-3" strokeWidth={2.2} />
            <span>Started {formatRelativeTime(audit.created_at)}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-hourglass-green transition-colors group-hover:text-hourglass-green-hover">
            Open
            <ArrowRight
              className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
              strokeWidth={2.2}
            />
          </span>
        </CardFooter>
        </Card>
      </Link>

      {!isDemo && (
        <div className="absolute right-2 top-2 z-10 opacity-0 transition-opacity duration-200 group-hover:opacity-100 focus-within:opacity-100">
          <AuditMenu
            auditId={audit.id}
            currentName={audit.company_name}
            stopPropagation
          />
        </div>
      )}
    </div>
  );
}
