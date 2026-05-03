import Link from 'next/link';
import { ArrowRight, MessageCircle, Workflow as WorkflowIcon } from 'lucide-react';
import { Card, CardBody, CardFooter } from '@/components/ui/Card';
import { Badge, type BadgeTone } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { cn, getInitials } from '@/lib/utils';
import type { InterviewStatus, TeamMemberWithStats } from '@/types';

export interface TeamMemberCardProps {
  member: TeamMemberWithStats;
  auditId: string;
}

const STATUS_LABEL: Record<InterviewStatus, string> = {
  pending: 'Not started',
  in_progress: 'In progress',
  completed: 'Completed',
};

const STATUS_TONE: Record<InterviewStatus, BadgeTone> = {
  pending: 'gray',
  in_progress: 'amber',
  completed: 'green',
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
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div
                className={cn(
                  'h-11 w-11 shrink-0 rounded-full bg-hourglass-green-light text-hourglass-green',
                  'flex items-center justify-center font-sans font-semibold text-[14px]'
                )}
                aria-hidden="true"
              >
                {initials}
              </div>
              <div className="min-w-0 flex-1">
                <h4 className="font-sans font-medium text-[15px] text-hourglass-black leading-snug">
                  {member.name}
                </h4>
                <p className="text-[12.5px] text-hourglass-muted leading-snug line-clamp-2">
                  {member.role}
                  {member.department ? (
                    <span className="text-hourglass-muted/70"> · {member.department}</span>
                  ) : null}
                </p>
              </div>
            </div>
            <Badge tone={STATUS_TONE[member.interview_status]}>
              {STATUS_LABEL[member.interview_status]}
            </Badge>
          </div>

          <div className="mt-1">
            {isCompleted && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <StatRow
                    icon={<MessageCircle className="h-3.5 w-3.5" strokeWidth={2} />}
                    label="messages"
                    value={member.message_count}
                  />
                  <StatRow
                    icon={<WorkflowIcon className="h-3.5 w-3.5" strokeWidth={2} />}
                    label="workflows"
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
                <div className="flex items-baseline justify-between">
                  <p className="text-[13px] text-hourglass-body">Interview underway</p>
                  <p className="text-[12px] font-mono tabular-nums text-hourglass-muted">
                    {member.message_count} {member.message_count === 1 ? 'message' : 'messages'} so far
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
        <CardFooter className="flex items-center justify-between">
          <span className="text-[12px] uppercase tracking-[0.14em] text-hourglass-muted font-medium">
            {isCompleted ? 'Transcript' : isInProgress ? 'Continue' : 'Begin'}
          </span>
          <span
            className={cn(
              'inline-flex items-center gap-1.5 text-[13px] font-medium transition-colors',
              isCompleted
                ? 'text-hourglass-body group-hover:text-hourglass-black'
                : 'text-hourglass-green group-hover:text-hourglass-green-hover'
            )}
          >
            {isCompleted
              ? 'View transcript'
              : isInProgress
                ? 'Continue interview'
                : 'Start interview'}
            <ArrowRight
              className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
              strokeWidth={2.2}
            />
          </span>
        </CardFooter>
      </Card>
    </Link>
  );
}

function StatRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
}) {
  return (
    <div className="flex items-center gap-2 rounded-lg bg-hourglass-bg/60 px-3 py-2 border border-hourglass-border-soft">
      <span className="flex h-6 w-6 items-center justify-center rounded-md bg-white text-hourglass-muted">
        {icon}
      </span>
      <div className="flex flex-col leading-none">
        <span className="font-mono text-[14px] tabular-nums text-hourglass-black font-medium">
          {value}
        </span>
        <span className="text-[10px] uppercase tracking-[0.14em] text-hourglass-muted mt-1">
          {label}
        </span>
      </div>
    </div>
  );
}
