import { Hourglass } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface TypingIndicatorProps {
  className?: string;
  showAvatar?: boolean;
  label?: string;
}

/**
 * A bubble that shows three pulsing dots, mirroring the agent message bubble
 * style so the conversation feels continuous while we wait for the response.
 */
export function TypingIndicator({
  className,
  showAvatar = true,
  label,
}: TypingIndicatorProps) {
  return (
    <div
      className={cn(
        'flex items-end gap-2.5 max-w-[85%] animate-fade-in',
        className
      )}
      aria-live="polite"
      aria-label="Agent is typing"
    >
      {showAvatar && (
        <div
          className={cn(
            'h-8 w-8 shrink-0 rounded-full',
            'bg-hourglass-green-light text-hourglass-green',
            'flex items-center justify-center',
            'ring-1 ring-white shadow-sm'
          )}
          aria-hidden="true"
        >
          <Hourglass className="h-4 w-4" strokeWidth={2.2} />
        </div>
      )}
      <div
        className={cn(
          'rounded-2xl rounded-tl-sm border border-hourglass-border-soft bg-white',
          'px-4 py-3 shadow-card flex items-center gap-1.5'
        )}
      >
        <span className="typing-dot" />
        <span className="typing-dot" />
        <span className="typing-dot" />
        {label && (
          <span className="ml-2 text-[12px] text-hourglass-muted">{label}</span>
        )}
      </div>
    </div>
  );
}
