import {
  CheckCircle2,
  Circle,
  Clock,
  ListChecks,
  MessageSquare,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { Badge, type BadgeTone } from '@/components/ui/Badge';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/ProgressBar';
import {
  AgentThinkingPanel,
  type AgentThinkingState,
} from '@/components/interview/AgentThinkingPanel';
import { cn, formatRelativeTime, getInitials } from '@/lib/utils';
import { INTERVIEW_ALL_TOPICS, INTERVIEW_TARGET_EXCHANGES } from '@/lib/interview-engine';
import type {
  ExtractedData,
  InterviewStatus as IS,
  TeamMember,
  TopicCategory,
} from '@/types';

const EMPTY_EXTRACTED: ExtractedData = {
  tasks: [],
  tools: [],
  pain_points: [],
  handoffs: [],
  time_estimates: {},
  data_flows: [],
  errors_mentioned: [],
  wishes: [],
};

export interface InterviewStatusProps {
  member: TeamMember;
  exchangeCount: number;
  topicsCovered: TopicCategory[];
  extracted: ExtractedData | null;
  isClosing?: boolean;
  startedAt?: string | null;
  agentState?: AgentThinkingState;
  className?: string;
}

const TOPIC_LABEL: Record<TopicCategory, string> = {
  daily_tasks: 'Daily routine',
  tools_used: 'Tools and systems',
  pain_points: 'Pain points',
  manual_processes: 'Manual processes',
  collaboration: 'Handoffs and collaboration',
  data_flow: 'Data movement',
  wishlist: 'Wish list',
  errors: 'Errors and rework',
  general: 'General',
};

const STATUS_LABEL: Record<IS, string> = {
  pending: 'Not started',
  in_progress: 'In progress',
  completed: 'Completed',
};

const STATUS_TONE: Record<IS, BadgeTone> = {
  pending: 'gray',
  in_progress: 'amber',
  completed: 'green',
};

/**
 * Right-rail panel that shows the live state of the interview:
 * - Member identity card
 * - Progress against the ~12 exchange target
 * - Topics covered / remaining
 * - Live insights derived from extracted_data
 */
export function InterviewStatus({
  member,
  exchangeCount,
  topicsCovered,
  extracted,
  isClosing = false,
  startedAt,
  agentState = 'listening',
  className,
}: InterviewStatusProps) {
  const topicsRemaining = INTERVIEW_ALL_TOPICS.filter(
    (t) => !topicsCovered.includes(t)
  );

  const progress = Math.min(
    100,
    Math.round((exchangeCount / INTERVIEW_TARGET_EXCHANGES) * 100)
  );

  const status: IS = isClosing
    ? 'completed'
    : exchangeCount > 0
      ? 'in_progress'
      : member.interview_status;

  const initials = getInitials(member.name);

  const tools = extracted?.tools ?? [];
  const painPoints = extracted?.pain_points ?? [];
  const wishes = extracted?.wishes ?? [];
  const handoffs = extracted?.handoffs ?? [];
  const timeEstimates = extracted ? Object.values(extracted.time_estimates) : [];

  const insights: Array<{
    icon: React.ReactNode;
    label: string;
    text: string;
  }> = [];

  if (tools.length) {
    insights.push({
      icon: <Wrench className="h-3.5 w-3.5" strokeWidth={2.2} />,
      label: 'Tools mentioned',
      text: tools.slice(0, 6).join(', '),
    });
  }
  if (painPoints.length) {
    insights.push({
      icon: <MessageSquare className="h-3.5 w-3.5" strokeWidth={2.2} />,
      label: 'Friction',
      text: painPoints[0],
    });
  }
  if (timeEstimates.length) {
    insights.push({
      icon: <Clock className="h-3.5 w-3.5" strokeWidth={2.2} />,
      label: 'Time spent',
      text: timeEstimates.slice(0, 2).join(' / '),
    });
  }
  if (handoffs.length) {
    insights.push({
      icon: <ListChecks className="h-3.5 w-3.5" strokeWidth={2.2} />,
      label: 'Handoff',
      text: handoffs[0],
    });
  }
  if (wishes.length) {
    insights.push({
      icon: <Sparkles className="h-3.5 w-3.5" strokeWidth={2.2} />,
      label: 'Wish',
      text: wishes[0],
    });
  }

  return (
    <aside className={cn('flex flex-col gap-4', className)}>
      {/* Live agent thinking — what the agent is doing right now */}
      <AgentThinkingPanel
        state={isClosing ? 'speaking' : agentState}
        exchangeCount={exchangeCount}
        topicsCovered={topicsCovered}
        extracted={extracted ?? EMPTY_EXTRACTED}
      />

      {/* Member identity */}
      <Card>
        <CardBody className="space-y-4">
          <div className="flex items-start gap-3">
            <div
              className={cn(
                'h-12 w-12 shrink-0 rounded-full',
                'bg-hourglass-green-light text-hourglass-green',
                'flex items-center justify-center font-medium text-[15px]'
              )}
              aria-hidden="true"
            >
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="font-sans font-medium text-[15px] text-hourglass-black leading-tight truncate">
                {member.name}
              </h3>
              <p className="mt-0.5 text-[13px] text-hourglass-muted leading-snug truncate">
                {member.role}
                {member.department ? (
                  <>
                    <span className="text-hourglass-muted/70"> · </span>
                    {member.department}
                  </>
                ) : null}
              </p>
              <div className="mt-2 flex items-center gap-2">
                <Badge tone={STATUS_TONE[status]} size="sm">
                  <span
                    className={cn(
                      'inline-block h-1.5 w-1.5 rounded-full',
                      status === 'completed' && 'bg-hourglass-green',
                      status === 'in_progress' && 'bg-amber-500 animate-pulse-soft',
                      status === 'pending' && 'bg-gray-400'
                    )}
                  />
                  {STATUS_LABEL[status]}
                </Badge>
                {startedAt && (
                  <span className="text-[11px] text-hourglass-muted font-mono tabular-nums">
                    started {formatRelativeTime(startedAt)}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Progress */}
          <div className="space-y-2">
            <div className="flex items-baseline justify-between text-[12px]">
              <span className="text-hourglass-body">Exchanges</span>
              <span className="font-mono tabular-nums text-hourglass-black">
                {exchangeCount}
                <span className="text-hourglass-muted">
                  {' '}/ {INTERVIEW_TARGET_EXCHANGES}
                </span>
              </span>
            </div>
            <ProgressBar value={progress} tone={isClosing ? 'green' : 'amber'} />
          </div>
        </CardBody>
      </Card>

      {/* Topics covered */}
      <Card>
        <CardHeader className="pb-2">
          <h4 className="font-sans font-medium text-[14px] text-hourglass-black">
            Topics covered
          </h4>
        </CardHeader>
        <CardBody className="pt-0 space-y-3">
          {topicsCovered.length === 0 ? (
            <p className="text-[13px] text-hourglass-muted">
              The agent will probe these as the conversation flows.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {topicsCovered.map((t) => (
                <li
                  key={t}
                  className="flex items-center gap-2 text-[13px] text-hourglass-body"
                >
                  <CheckCircle2
                    className="h-4 w-4 shrink-0 text-hourglass-green"
                    strokeWidth={2.2}
                  />
                  <span>{TOPIC_LABEL[t]}</span>
                </li>
              ))}
            </ul>
          )}

          {topicsRemaining.length > 0 && (
            <div className="pt-2 border-t border-hourglass-border-soft">
              <p className="text-[11px] uppercase tracking-[0.14em] text-hourglass-muted mb-2">
                Yet to explore
              </p>
              <ul className="space-y-1.5">
                {topicsRemaining.map((t) => (
                  <li
                    key={t}
                    className="flex items-center gap-2 text-[13px] text-hourglass-muted"
                  >
                    <Circle
                      className="h-4 w-4 shrink-0 text-hourglass-border"
                      strokeWidth={2}
                    />
                    <span>{TOPIC_LABEL[t]}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </CardBody>
      </Card>

      {/* Live insights */}
      <Card tone="subtle">
        <CardHeader className="pb-2">
          <h4 className="font-sans font-medium text-[14px] text-hourglass-black">
            What&apos;s been heard so far
          </h4>
          <p className="mt-0.5 text-[12px] text-hourglass-muted">
            Insights extracted live as the interview unfolds.
          </p>
        </CardHeader>
        <CardBody className="pt-0">
          {insights.length === 0 ? (
            <p className="text-[13px] text-hourglass-muted italic">
              Insights will appear here as the conversation progresses.
            </p>
          ) : (
            <ul className="space-y-3">
              {insights.slice(0, 4).map((ins, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-white text-hourglass-green border border-hourglass-border-soft">
                    {ins.icon}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] uppercase tracking-[0.12em] text-hourglass-muted font-medium">
                      {ins.label}
                    </p>
                    <p className="mt-0.5 text-[13px] text-hourglass-body leading-snug line-clamp-3">
                      {ins.text}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>
    </aside>
  );
}
