'use client';

/**
 * AgentThinkingPanel
 *
 * The "live brain" for the interview sidebar. Designed so a viewer who isn't
 * the interviewee can glance at it and know what the agent is doing right
 * now and how the data is taking shape:
 *
 *   - State pulse (Listening / Analysing / Composing / Speaking) — the agent's
 *     conversational stance for the current turn.
 *   - Topic coverage chips — fills in green as topics get covered, with a
 *     soft scale-in animation on first appearance.
 *   - Live extracted data — Tools, Pain points, Time estimates. New tags
 *     pulse-in green when they arrive.
 *   - Exchange counter & thin progress bar against the ~12 turn target.
 *
 * Every visual change is intentional and small (200-500ms). No flashing.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Brain,
  Clock,
  Ear,
  MessageCircle,
  Pencil,
  Wrench,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  INTERVIEW_ALL_TOPICS,
  INTERVIEW_TARGET_EXCHANGES,
} from '@/lib/interview-engine';
import type { ExtractedData, TopicCategory } from '@/types';

export type AgentThinkingState = 'listening' | 'analysing' | 'composing' | 'speaking';

export interface AgentThinkingPanelProps {
  state: AgentThinkingState;
  exchangeCount: number;
  topicsCovered: TopicCategory[];
  extracted: ExtractedData;
  className?: string;
}

const TOPIC_LABEL: Record<TopicCategory, string> = {
  daily_tasks: 'Daily',
  tools_used: 'Tools',
  pain_points: 'Pain points',
  manual_processes: 'Manual',
  collaboration: 'Handoffs',
  data_flow: 'Data flow',
  wishlist: 'Wishes',
  errors: 'Errors',
  general: 'General',
};

const STATE_META: Record<
  AgentThinkingState,
  {
    label: string;
    helper: string;
    icon: React.ReactNode;
    dotClass: string;
    ringClass: string;
    textClass: string;
  }
> = {
  listening: {
    label: 'Listening',
    helper: 'Waiting for your reply',
    icon: <Ear className="h-3.5 w-3.5" strokeWidth={2.2} />,
    dotClass: 'bg-hourglass-muted',
    ringClass: 'bg-hourglass-muted/30',
    textClass: 'text-hourglass-body',
  },
  analysing: {
    label: 'Analysing',
    helper: 'Reading what was just said',
    icon: <Brain className="h-3.5 w-3.5" strokeWidth={2.2} />,
    dotClass: 'bg-amber-500',
    ringClass: 'bg-amber-500/35',
    textClass: 'text-amber-700',
  },
  composing: {
    label: 'Composing',
    helper: 'Drafting the next question',
    icon: <Pencil className="h-3.5 w-3.5" strokeWidth={2.2} />,
    dotClass: 'bg-hourglass-green',
    ringClass: 'bg-hourglass-green/35',
    textClass: 'text-hourglass-green',
  },
  speaking: {
    label: 'Speaking',
    helper: 'Reply just landed',
    icon: <MessageCircle className="h-3.5 w-3.5" strokeWidth={2.2} />,
    dotClass: 'bg-hourglass-green',
    ringClass: 'bg-hourglass-green/40',
    textClass: 'text-hourglass-green',
  },
};

export function AgentThinkingPanel({
  state,
  exchangeCount,
  topicsCovered,
  extracted,
  className,
}: AgentThinkingPanelProps) {
  const meta = STATE_META[state];
  const isActive = state === 'analysing' || state === 'composing';

  // Track which topics + tag values are "freshly arrived" so we can animate
  // them in. We rely on a ref-based diff each render rather than inferring
  // from upstream events, so this works even when the panel hydrates with
  // a non-empty list (no spurious flash on mount).
  const seenTopicsRef = useRef<Set<string>>(new Set(topicsCovered));
  const [freshTopics, setFreshTopics] = useState<Set<string>>(new Set());

  useEffect(() => {
    const next = new Set<string>();
    for (const t of topicsCovered) {
      if (!seenTopicsRef.current.has(t)) {
        next.add(t);
        seenTopicsRef.current.add(t);
      }
    }
    if (next.size === 0) return;
    setFreshTopics(next);
    const timer = window.setTimeout(() => setFreshTopics(new Set()), 700);
    return () => window.clearTimeout(timer);
  }, [topicsCovered]);

  const tools = extracted?.tools ?? [];
  const painPoints = extracted?.pain_points ?? [];
  const timeEstimates = extracted?.time_estimates ?? {};

  const timeEntries = useMemo(
    () =>
      Object.entries(timeEstimates).map(
        ([k, v]) => `${k}: ${v}`
      ),
    [timeEstimates]
  );

  const exchangeProgress = Math.min(
    100,
    Math.round((exchangeCount / INTERVIEW_TARGET_EXCHANGES) * 100)
  );

  return (
    <div
      className={cn(
        'rounded-card border border-hourglass-border bg-white shadow-card',
        'flex flex-col gap-4 p-4',
        className
      )}
    >
      {/* State pulse ------------------------------------------------------ */}
      <div className="flex items-center gap-3">
        <span className="relative inline-flex h-7 w-7 items-center justify-center">
          {isActive && (
            <span
              aria-hidden="true"
              className={cn(
                'absolute inset-0 rounded-full animate-pulse-soft',
                meta.ringClass
              )}
            />
          )}
          <span
            className={cn(
              'relative inline-flex h-2 w-2 rounded-full',
              meta.dotClass,
              isActive && 'animate-pulse-soft'
            )}
          />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                'inline-flex h-5 w-5 items-center justify-center rounded-md bg-hourglass-bg',
                meta.textClass
              )}
            >
              {meta.icon}
            </span>
            <p
              className={cn(
                'text-[12.5px] font-semibold uppercase tracking-[0.14em]',
                meta.textClass
              )}
            >
              {meta.label}
            </p>
          </div>
          <p className="mt-1 text-[12px] text-hourglass-muted leading-snug">
            {meta.helper}
          </p>
        </div>
      </div>

      {/* Topic coverage --------------------------------------------------- */}
      <div className="space-y-2">
        <div className="flex items-baseline justify-between">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-hourglass-muted">
            Topics
          </p>
          <p className="font-mono text-[11px] tabular-nums text-hourglass-muted">
            {topicsCovered.length}/{INTERVIEW_ALL_TOPICS.length}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {INTERVIEW_ALL_TOPICS.map((topic) => {
            const covered = topicsCovered.includes(topic);
            const justArrived = freshTopics.has(topic);
            return (
              <span
                key={topic}
                className={cn(
                  'inline-flex items-center rounded-pill border px-2 py-0.5 text-[11px] font-medium',
                  'transition-all duration-300',
                  covered
                    ? 'border-hourglass-green/25 bg-hourglass-green-light text-hourglass-green'
                    : 'border-hourglass-border-soft bg-white text-hourglass-muted',
                  justArrived && 'animate-slide-up'
                )}
              >
                {TOPIC_LABEL[topic] ?? topic}
              </span>
            );
          })}
        </div>
      </div>

      {/* Live data stream ------------------------------------------------- */}
      <div className="space-y-2.5 border-t border-hourglass-border-soft pt-3">
        <DataRow
          icon={<Wrench className="h-3 w-3" strokeWidth={2.4} />}
          label="Tools mentioned"
          values={tools}
          tone="green"
          emptyHint="None heard yet"
        />
        <DataRow
          icon={<MessageCircle className="h-3 w-3" strokeWidth={2.4} />}
          label="Pain points"
          values={painPoints.map((p) => p)}
          tone="amber"
          emptyHint="None raised yet"
        />
        <DataRow
          icon={<Clock className="h-3 w-3" strokeWidth={2.4} />}
          label="Time estimates"
          values={timeEntries}
          tone="green"
          emptyHint="None volunteered yet"
        />
      </div>

      {/* Exchange counter ------------------------------------------------- */}
      <div className="space-y-1.5 border-t border-hourglass-border-soft pt-3">
        <div className="flex items-baseline justify-between text-[11px]">
          <span className="font-semibold uppercase tracking-[0.14em] text-hourglass-muted">
            Exchanges
          </span>
          <span className="font-mono tabular-nums text-hourglass-black">
            {exchangeCount}
            <span className="text-hourglass-muted">
              {' '}of ~{INTERVIEW_TARGET_EXCHANGES}
            </span>
          </span>
        </div>
        <div className="h-1 w-full overflow-hidden rounded-full bg-hourglass-border-soft">
          <div
            className="h-full rounded-full bg-hourglass-green transition-[width] duration-500 ease-out"
            style={{ width: `${exchangeProgress}%` }}
          />
        </div>
      </div>
    </div>
  );
}

// ----------------------------------------------------------------------------

function DataRow({
  icon,
  label,
  values,
  tone,
  emptyHint,
}: {
  icon: React.ReactNode;
  label: string;
  values: string[];
  tone: 'green' | 'amber';
  emptyHint: string;
}) {
  // Track which values are new since the last render and pulse them in.
  const seenRef = useRef<Set<string>>(new Set(values));
  const [fresh, setFresh] = useState<Set<string>>(new Set());

  useEffect(() => {
    const incoming = new Set<string>();
    for (const v of values) {
      if (!seenRef.current.has(v)) {
        incoming.add(v);
        seenRef.current.add(v);
      }
    }
    if (incoming.size === 0) return;
    setFresh(incoming);
    const t = window.setTimeout(() => setFresh(new Set()), 700);
    return () => window.clearTimeout(t);
  }, [values]);

  // If a value disappears (rare; full-replace on each turn) drop it from
  // the seen set so a later re-arrival pulses again.
  useEffect(() => {
    const allowed = new Set(values);
    for (const v of seenRef.current) {
      if (!allowed.has(v)) seenRef.current.delete(v);
    }
  }, [values]);

  return (
    <div className="flex items-start gap-2">
      <span
        className={cn(
          'mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md',
          tone === 'green'
            ? 'bg-hourglass-green-light text-hourglass-green'
            : 'bg-amber-50 text-amber-700'
        )}
      >
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-hourglass-muted">
          {label}
        </p>
        {values.length === 0 ? (
          <p className="mt-1 text-[12px] text-hourglass-muted/80 italic">
            {emptyHint}
          </p>
        ) : (
          <div className="mt-1 flex flex-wrap gap-1">
            {values.slice(0, 8).map((v, i) => {
              const isFresh = fresh.has(v);
              return (
                <span
                  key={`${v}-${i}`}
                  className={cn(
                    'inline-flex items-center rounded-pill border px-2 py-0.5 text-[11px]',
                    'transition-all duration-300',
                    tone === 'green'
                      ? 'border-hourglass-green/25 bg-hourglass-green-light text-hourglass-green'
                      : 'border-amber-200 bg-amber-50 text-amber-700',
                    isFresh && 'animate-slide-up shadow-green-glow'
                  )}
                  title={v}
                >
                  <span className="max-w-[18ch] truncate">{v}</span>
                </span>
              );
            })}
            {values.length > 8 && (
              <span className="inline-flex items-center rounded-pill border border-hourglass-border-soft bg-white px-2 py-0.5 text-[11px] text-hourglass-muted">
                +{values.length - 8}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
