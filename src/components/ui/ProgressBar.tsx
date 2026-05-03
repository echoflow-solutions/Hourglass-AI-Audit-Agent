import { cn } from '@/lib/utils';

export interface ProgressBarProps {
  value: number; // 0-100
  className?: string;
  tone?: 'green' | 'amber' | 'red' | 'auto';
  showLabel?: boolean;
  label?: string;
  size?: 'sm' | 'md';
}

export function ProgressBar({
  value,
  className,
  tone = 'green',
  showLabel = false,
  label,
  size = 'md',
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, value));

  const fillTone =
    tone === 'auto'
      ? clamped >= 70
        ? 'bg-hourglass-green'
        : clamped >= 40
          ? 'bg-amber-500'
          : 'bg-red-500'
      : tone === 'green'
        ? 'bg-hourglass-green'
        : tone === 'amber'
          ? 'bg-amber-500'
          : 'bg-red-500';

  return (
    <div className={cn('w-full', className)}>
      {(showLabel || label) && (
        <div className="flex items-center justify-between text-xs mb-1.5">
          <span className="text-hourglass-body">{label ?? 'Progress'}</span>
          <span className="font-mono text-hourglass-black tabular-nums">{Math.round(clamped)}%</span>
        </div>
      )}
      <div
        className={cn(
          'w-full overflow-hidden rounded-full bg-hourglass-border-soft',
          size === 'sm' ? 'h-1' : 'h-2'
        )}
      >
        <div
          className={cn('h-full rounded-full transition-[width] duration-700 ease-out', fillTone)}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}
