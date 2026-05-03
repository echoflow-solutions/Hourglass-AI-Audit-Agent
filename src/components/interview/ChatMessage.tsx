import { Hourglass } from 'lucide-react';
import { cn, formatRelativeTime, getInitials } from '@/lib/utils';
import type { MessageRole, MessageType, TopicCategory } from '@/types';

export interface ChatMessageProps {
  role: MessageRole;
  content: string;
  timestamp?: string | null;
  memberName: string;
  message_type?: MessageType | null;
  topic_category?: TopicCategory | null;
  isStreaming?: boolean;
  className?: string;
}

const TOPIC_LABEL: Record<TopicCategory, string> = {
  daily_tasks: 'Daily routine',
  tools_used: 'Tools',
  pain_points: 'Pain points',
  manual_processes: 'Manual work',
  collaboration: 'Handoffs',
  data_flow: 'Data flow',
  wishlist: 'Wish list',
  errors: 'Errors',
  general: 'General',
};

/**
 * A single message bubble in the audit interview chat.
 * - Agent: avatar on left, white bubble.
 * - User: avatar on right, dark bubble with member initials.
 */
export function ChatMessage({
  role,
  content,
  timestamp,
  memberName,
  message_type,
  topic_category,
  isStreaming = false,
  className,
}: ChatMessageProps) {
  const isAgent = role === 'agent';
  const initials = getInitials(memberName) || 'YOU';

  const showTopic =
    isAgent &&
    topic_category &&
    topic_category !== 'general' &&
    message_type !== 'greeting' &&
    message_type !== 'closing' &&
    message_type !== 'summary';

  return (
    <div
      className={cn(
        'flex w-full animate-slide-up',
        isAgent ? 'justify-start' : 'justify-end',
        className
      )}
    >
      <div
        className={cn(
          'flex items-end gap-2.5 max-w-[88%] sm:max-w-[80%]',
          isAgent ? 'flex-row' : 'flex-row-reverse'
        )}
      >
        {/* Avatar */}
        <div
          className={cn(
            'h-8 w-8 shrink-0 rounded-full',
            'flex items-center justify-center',
            'ring-1 ring-white shadow-sm select-none',
            isAgent
              ? 'bg-hourglass-green-light text-hourglass-green'
              : 'bg-hourglass-black text-white text-[11px] font-medium'
          )}
          aria-hidden="true"
        >
          {isAgent ? (
            <Hourglass className="h-4 w-4" strokeWidth={2.2} />
          ) : (
            initials
          )}
        </div>

        {/* Bubble + meta */}
        <div className={cn('flex flex-col min-w-0', isAgent ? 'items-start' : 'items-end')}>
          <div
            className={cn(
              'px-4 py-3 shadow-card whitespace-pre-wrap break-words',
              'text-[14.5px] leading-relaxed',
              isAgent
                ? 'rounded-2xl rounded-tl-sm border border-hourglass-border-soft bg-white text-hourglass-body'
                : 'rounded-2xl rounded-tr-sm bg-hourglass-black text-white'
            )}
          >
            {content}
            {isStreaming && isAgent && (
              <span
                className="ml-0.5 inline-block h-3 w-[2px] -mb-0.5 bg-hourglass-green animate-pulse-soft align-baseline"
                aria-hidden="true"
              />
            )}
          </div>

          <div
            className={cn(
              'mt-1.5 flex items-center gap-2 text-[11px] text-hourglass-muted',
              isAgent ? 'pl-1' : 'pr-1'
            )}
          >
            {showTopic && topic_category && (
              <span className="inline-flex items-center rounded-full border border-hourglass-border-soft bg-white/60 px-2 py-0.5 text-[10px] uppercase tracking-[0.12em] text-hourglass-muted">
                {TOPIC_LABEL[topic_category]}
              </span>
            )}
            {timestamp && (
              <span className="font-mono tabular-nums">
                {formatRelativeTime(timestamp)}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
