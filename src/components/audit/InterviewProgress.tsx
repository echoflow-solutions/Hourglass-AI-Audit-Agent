import { Card, CardBody } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { cn } from '@/lib/utils';
import type { TeamMember } from '@/types';

export interface InterviewProgressProps {
  members: TeamMember[];
}

export function InterviewProgress({ members }: InterviewProgressProps) {
  const total = members.length;
  const completed = members.filter((m) => m.interview_status === 'completed').length;
  const inProgress = members.filter((m) => m.interview_status === 'in_progress').length;
  const pending = members.filter((m) => m.interview_status === 'pending').length;
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;

  const tiles: Array<{ label: string; value: number; emphasis?: 'green' | 'amber' | 'gray' }> = [
    { label: 'Total', value: total, emphasis: 'gray' },
    { label: 'Completed', value: completed, emphasis: 'green' },
    { label: 'In Progress', value: inProgress, emphasis: 'amber' },
    { label: 'Pending', value: pending, emphasis: 'gray' },
  ];

  return (
    <Card>
      <CardBody className="space-y-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h4 className="font-sans font-medium text-[15px] text-hourglass-black">
              Interview Progress
            </h4>
            <p className="mt-1 text-[13px] text-hourglass-muted">
              {completed} of {total} {total === 1 ? 'interview' : 'interviews'} complete
            </p>
          </div>
          <div className="flex items-baseline gap-2 md:gap-3">
            <span className="font-mono text-[28px] leading-none tabular-nums text-hourglass-black font-medium">
              {percent}
            </span>
            <span className="font-mono text-[14px] leading-none tabular-nums text-hourglass-muted">
              %
            </span>
          </div>
        </div>

        <ProgressBar value={percent} tone="green" />

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {tiles.map((tile) => (
            <ProgressTile key={tile.label} {...tile} />
          ))}
        </div>
      </CardBody>
    </Card>
  );
}

function ProgressTile({
  label,
  value,
  emphasis = 'gray',
}: {
  label: string;
  value: number;
  emphasis?: 'green' | 'amber' | 'gray';
}) {
  const accent = {
    green: 'text-hourglass-green',
    amber: 'text-amber-700',
    gray: 'text-hourglass-black',
  }[emphasis];

  return (
    <div
      className={cn(
        'rounded-card border border-hourglass-border-soft bg-hourglass-bg/50 px-4 py-3.5',
        'transition-colors duration-200 hover:border-hourglass-border'
      )}
    >
      <div className={cn('font-mono text-[26px] leading-none tabular-nums font-medium', accent)}>
        {value}
      </div>
      <div className="mt-2 text-eyebrow uppercase text-hourglass-muted">{label}</div>
    </div>
  );
}
