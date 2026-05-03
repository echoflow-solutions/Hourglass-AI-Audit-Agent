'use client';

import { ChevronRight, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface AutoRespondPanelProps {
  responses: string[];
  index: number;
  disabled?: boolean;
  onSelect: (text: string) => void;
  className?: string;
}

/**
 * Demo-only panel that surfaces 1-2 pre-written quick replies for Tom Bradley's
 * pending interview, so reviewers can speed-run a believable conversation
 * without having to invent answers themselves.
 */
export function AutoRespondPanel({
  responses,
  index,
  disabled = false,
  onSelect,
  className,
}: AutoRespondPanelProps) {
  const remaining = responses.slice(index, index + 2);
  if (remaining.length === 0) return null;

  return (
    <div
      className={cn(
        'rounded-card border border-dashed border-hourglass-border bg-hourglass-bg/50',
        'p-3 sm:p-4 mb-3 animate-fade-in',
        className
      )}
      aria-label="Demo quick replies"
    >
      <div className="flex items-center gap-2 mb-2.5">
        <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-hourglass-green-light text-hourglass-green">
          <Sparkles className="h-3 w-3" strokeWidth={2.4} />
        </span>
        <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-hourglass-muted">
          Demo quick replies
        </p>
        <p className="hidden sm:block text-[12px] text-hourglass-muted">
          click one to send as Tom
        </p>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {remaining.map((text, i) => (
          <button
            key={`${index}-${i}`}
            type="button"
            disabled={disabled}
            onClick={() => onSelect(text)}
            className={cn(
              'group text-left rounded-xl border border-hourglass-border-soft bg-white',
              'px-3 py-2.5 text-[13px] leading-snug text-hourglass-body',
              'transition-all duration-200',
              'hover:border-hourglass-green/40 hover:shadow-card-hover hover:-translate-y-px',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hourglass-green/40',
              'disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0'
            )}
          >
            <span className="block line-clamp-2 text-hourglass-body">{text}</span>
            <span
              className={cn(
                'mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-hourglass-muted',
                'group-hover:text-hourglass-green transition-colors'
              )}
            >
              Send as Tom
              <ChevronRight
                className="h-3 w-3 transition-transform group-hover:translate-x-0.5"
                strokeWidth={2.2}
              />
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
