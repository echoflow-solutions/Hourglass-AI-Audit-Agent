import Link from 'next/link';
import { ArrowRight, MessageCircle, Workflow as WorkflowIcon } from 'lucide-react';
import { Card, CardBody, CardFooter } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { cn, getInitials } from '@/lib/utils';
import type { InterviewStatus, TeamMemberWithStats } from '@/types';

export interface TeamMemberCardProps {
  member: TeamMemberWithStats;
  auditId: string;
}

// Compact one-word labels — the verbose "Not started" badge ate enough width
// in narrow card columns that the member name had to wrap to two lines. This
// is the same status with a tighter footprint.
const STATUS_LABEL: Record<InterviewStatus, string> = {
  pending: 'Pending',
  in_progress: 'Active',
  completed: 'Done',
};

const STATUS_DOT: Record<InterviewStatus, string> = {
  pending: 'bg-hourglass-border',
  in_progress: 'bg-amber-500',
  completed: 'bg-hourglass-green',
};

const STATUS_TEXT: Record<InterviewStatus, string> = {
  pending: 'text-hourglass-muted',
  in_progress: 'text-amber-700',
  completed: 'text-hourglass-green',
};

// Heuristic: assume a "complete" interview lands around ~16 messages.
// Use 14 as the soft target so in-progress interviews hover at ~50-70%.
const TARGET_MESSAGES = 14;

export function TeamMemberCard({ member, auditId }: TeamMemberCardProps) {
  const interviewHref = `/audit/${auditId}/interview/${member.id}`;
  const initials = getInitials(member.name);
  const isCompleted = member.interview_status === 'completed';
  const isInProgress = member.interview_status === 'in_progress';

  const progressPercent = isCompleted
    ? 100
    : isInProgress
      ? Math.min(95, Math.round((member.message_count / TARGET_MESSAGES) * 100))
      : 0;

  return (
    <Link
      href={interviewHref}
      className="block group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hourglass-green/40 focus-visible:ring-offset-2 focus-visible:ring-offset-hourglass-bg rounded-card"
    >
      <Card interactive className="h-full flex flex-col">
        <CardBody className="flex-1 flex flex-col gap-4">
          {/* Header: avatar + name/role + tiny status pip in the corner */}
          <div className="flex items-start gap-3 min-w-0">
            <div
              className={cn(
                'h-10 w-10 shrink-0 rounded-full bg-hourglass-green-light text-hourglass-green',
                'flex items-center justify-center font-sans font-semibold text-[13px]'
              )}
              aria-hidden="true"
            >
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 min-w-0">
                <h4 className="font-sans font-medium text-[15px] text-hourglass-black leading-tight truncate min-w-0 flex-1">
                  {member.name}
                </h4>
                <span
                  className={cn(
                    'inline-flex shrink-0 items-center gap-1 text-[10.5px] font-medium uppercase tracking-wide',
                    STATUS_TEXT[member.interview_status]
                  )}
                  aria-label={`Interview status: ${STATUS_LABEL[member.interview_status]}`}
                >
                  <span
                    className={cn(
                      'h-1.5 w-1.5 rounded-full',
                      STATUS_DOT[member.interview_status],
                      isInProgress && 'animate-pulse-soft'
                    )}
                    aria-hidden="true"
                  />
                  {STATUS_LABEL[member.interview_status]}
                </span>
              </div>
              <p className="mt-0.5 text-[12.5px] text-hourglass-muted leading-tight truncate">
                {member.role}
                {member.department ? (
                  <span className="text-hourglass-muted/70"> · {member.department}</span>
                ) : null}
              </p>
            </div>
          </div>

          <div className="mt-1">
            {isCompleted && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <StatTile
                    icon={<MessageCircle className="h-3.5 w-3.5" strokeWidth={2} />}
                    label="Messages"
                    value={member.message_count}
                  />
                  <StatTile
                    icon={<WorkflowIcon className="h-3.5 w-3.5" strokeWidth={2} />}
                    label="Workflows"
                    value={member.workflows_identified}
                  />
                </div>
                {member.primary_pain_point && (
                  <p className="text-[13px] italic text-hourglass-body leading-relaxed line-clamp-2">
                    &ldquo;{member.primary_pain_point}&rdquo;
                  </p>
                )}
              </div>
            )}

            {isInProgress && (
              <div className="space-y-3">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-[13px] text-hourglass-body truncate">Interview underway</p>
                  <p className="text-[12px] font-mono tabular-nums text-hourglass-muted shrink-0">
                    {member.message_count} {member.message_count === 1 ? 'msg' : 'msgs'}
                  </p>
                </div>
                <ProgressBar value={progressPercent} tone="amber" />
              </div>
            )}

            {member.interview_status === 'pending' && (
              <div className="rounded-card border border-dashed border-hourglass-border bg-hourglass-bg/60 px-4 py-4 text-center">
                <p className="text-[13px] text-hourglass-muted">
                  No interview yet. Start when ready.
                </p>
              </div>
            )}
          </div>
        </CardBody>
        <CardFooter className="flex items-center justify-between gap-2">
          <span className="text-[11px] uppercase tracking-[0.1em] text-hourglass-muted font-medium shrink-0">
            {isCompleted ? 'Transcript' : isInProgress ? 'Continue' : 'Begin'}
          </span>
          <span
            className={cn(
              'inline-flex items-center gap-1.5 text-[13px] font-medium transition-colors min-w-0',
              isCompleted
                ? 'text-hourglass-body group-hover:text-hourglass-black'
                : 'text-hourglass-green group-hover:text-hourglass-green-hover'
            )}
          >
            <span className="truncate">
              {isCompleted
                ? 'View transcript'
                : isInProgress
                  ? 'Continue interview'
                  : 'Start interview'}
            </span>
            <ArrowRight
              className="h-3.5 w-3.5 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
              strokeWidth={2.2}
            />
          </span>
        </CardFooter>
      </Card>
    </Link>
  );
}

function StatTile({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
}) {
  return (
    <div className="flex items-center gap-2 rounded-lg bg-hourglass-bg/60 px-2.5 py-2 border border-hourglass-border-soft min-w-0 overflow-hidden">
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-white text-hourglass-muted">
        {icon}
      </span>
      <div className="flex flex-col min-w-0 leading-tight">
        <span className="font-mono text-[14px] tabular-nums text-hourglass-black font-medium">
          {value}
        </span>
        <span className="text-[10.5px] text-hourglass-muted truncate">
          {label}
        </span>
      </div>
    </div>
  );
}
