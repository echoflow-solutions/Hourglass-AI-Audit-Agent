'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Hourglass,
  Loader2,
  Send,
  Sparkles,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { ChatMessage } from './ChatMessage';
import { TypingIndicator } from './TypingIndicator';
import { InterviewStatus } from './InterviewStatus';
import type { AgentThinkingState } from './AgentThinkingPanel';
import { AutoRespondPanel } from './AutoRespondPanel';
import { VoiceInput } from './VoiceInput';
import { cn } from '@/lib/utils';
import {
  INTERVIEW_TARGET_EXCHANGES,
  summariseInterviewClientSide,
} from '@/lib/interview-engine';
import type {
  Audit,
  ExtractedData,
  InterviewMessage,
  TeamMember,
  TopicCategory,
} from '@/types';

const META_MARKER = '[[META]]';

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

export interface ChatInterfaceProps {
  audit: Audit;
  member: TeamMember;
  initialMessages: InterviewMessage[];
  autoResponses?: string[];
}

interface StreamMeta {
  agent_message: string;
  agent_message_id: string;
  user_message_id?: string;
  created_at: string;
  is_closing: boolean;
  exchange_count: number;
  topics_covered: TopicCategory[];
  extracted: ExtractedData;
  message_type: InterviewMessage['message_type'];
  topic_category: TopicCategory | null;
}

export function ChatInterface({
  audit,
  member,
  initialMessages,
  autoResponses,
}: ChatInterfaceProps) {
  // ----- State -----
  const [messages, setMessages] = useState<InterviewMessage[]>(initialMessages);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [streamingText, setStreamingText] = useState<string | null>(null);
  const [streamingMeta, setStreamingMeta] = useState<{
    message_type: InterviewMessage['message_type'];
    topic_category: TopicCategory | null;
  } | null>(null);
  const [bootstrapping, setBootstrapping] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [autoIndex, setAutoIndex] = useState(0);

  // Live state for sidebar — start by deriving from initial history.
  const initialDerived = useMemo(
    () => summariseInterviewClientSide(initialMessages),
    [initialMessages]
  );
  const [topicsCovered, setTopicsCovered] = useState<TopicCategory[]>(
    initialDerived.topics_covered
  );
  const [exchangeCount, setExchangeCount] = useState<number>(
    initialDerived.exchange_count
  );
  const [extracted, setExtracted] = useState<ExtractedData>(EMPTY_EXTRACTED);
  const [isClosing, setIsClosing] = useState<boolean>(
    member.interview_status === 'completed'
  );
  const [agentState, setAgentState] = useState<AgentThinkingState>(
    member.interview_status === 'completed' ? 'speaking' : 'listening'
  );
  const speakingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Voice input — true while the user is speaking via Web Speech API. Used
  // to gently tint the textarea border green so they have visual feedback.
  const [voiceListening, setVoiceListening] = useState(false);

  // ----- Refs -----
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const bootstrappedRef = useRef(false);

  // ----- Derived -----
  const progressPct = Math.min(
    100,
    Math.round((exchangeCount / INTERVIEW_TARGET_EXCHANGES) * 100)
  );

  const showAutoPanel =
    Array.isArray(autoResponses) &&
    autoResponses.length > 0 &&
    autoIndex < autoResponses.length &&
    !isClosing;

  const inputDisabled = sending || isClosing || bootstrapping;

  // ----- Auto-scroll to newest message -----
  const scrollToBottom = useCallback((smooth = true) => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({
      top: el.scrollHeight,
      behavior: smooth ? 'smooth' : 'auto',
    });
  }, []);

  useEffect(() => {
    scrollToBottom(true);
  }, [messages, streamingText, scrollToBottom]);

  // Initial scroll without animation
  useEffect(() => {
    scrollToBottom(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Cleanup the speaking timer on unmount.
  useEffect(() => {
    return () => {
      if (speakingTimerRef.current) {
        clearTimeout(speakingTimerRef.current);
        speakingTimerRef.current = null;
      }
    };
  }, []);

  // ----- Bootstrap: if no agent greeting yet, ask the API for one -----
  useEffect(() => {
    if (bootstrappedRef.current) return;
    bootstrappedRef.current = true;

    const hasAgentGreeting = initialMessages.some((m) => m.role === 'agent');
    if (hasAgentGreeting) return;

    setBootstrapping(true);
    fetch('/api/interview/start', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        audit_id: audit.id,
        team_member_id: member.id,
      }),
    })
      .then(async (r) => {
        if (!r.ok) {
          const txt = await r.text();
          throw new Error(`start failed (${r.status}): ${txt}`);
        }
        return r.json() as Promise<{
          ok: boolean;
          messages: InterviewMessage[];
        }>;
      })
      .then((data) => {
        if (data?.messages?.length) {
          setMessages(data.messages);
        }
      })
      .catch((err) => {
        console.error(err);
        setError("Couldn't start the interview. Please refresh and try again.");
      })
      .finally(() => setBootstrapping(false));
  }, [audit.id, initialMessages, member.id]);

  // ----- Auto-grow textarea -----
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = '0px';
    const next = Math.min(el.scrollHeight, 6 * 24 + 16); // ~6 rows
    el.style.height = `${next}px`;
  }, [input]);

  // ----- Send a message -----
  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || sending || isClosing) return;
      setError(null);
      setSending(true);

      // Cancel any pending "speaking → listening" reset so the next turn's
      // analysing pulse renders cleanly.
      if (speakingTimerRef.current) {
        clearTimeout(speakingTimerRef.current);
        speakingTimerRef.current = null;
      }
      // The agent is reading what the interviewee just said.
      setAgentState('analysing');

      // Optimistically append the user message
      const optimisticUserId = `optimistic-${Date.now()}`;
      const optimisticUser: InterviewMessage = {
        id: optimisticUserId,
        audit_id: audit.id,
        team_member_id: member.id,
        role: 'user',
        content: trimmed,
        message_type: 'answer',
        topic_category: null,
        created_at: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, optimisticUser]);
      setInput('');
      setStreamingText('');
      setStreamingMeta(null);

      try {
        const res = await fetch('/api/interview/stream', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            audit_id: audit.id,
            team_member_id: member.id,
            user_message: trimmed,
          }),
        });

        if (!res.ok || !res.body) {
          // Fallback: try non-streaming endpoint
          await sendNonStreaming(trimmed, optimisticUserId);
          return;
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let metaParsed: StreamMeta | null = null;
        let composingFlipped = false;

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const markerIdx = buffer.indexOf(META_MARKER);
          if (markerIdx === -1) {
            setStreamingText(buffer);
          } else {
            const visible = buffer.slice(0, markerIdx).replace(/\n+$/, '');
            setStreamingText(visible);
            // Try to parse the meta if it has fully arrived
            const trailer = buffer.slice(markerIdx + META_MARKER.length);
            try {
              metaParsed = JSON.parse(trailer) as StreamMeta;
            } catch {
              // Wait for more bytes
            }
          }

          // First visible byte → flip from analysing to composing.
          if (!composingFlipped && buffer.length > 0) {
            composingFlipped = true;
            setAgentState('composing');
          }
        }

        // Stream finished — flush
        const finalText = (
          metaParsed?.agent_message ??
          buffer.split(META_MARKER)[0] ??
          ''
        )
          .replace(/\n+$/, '')
          .trim();

        const agentMessage: InterviewMessage = {
          id: metaParsed?.agent_message_id ?? `agent-${Date.now()}`,
          audit_id: audit.id,
          team_member_id: member.id,
          role: 'agent',
          content: finalText,
          message_type: metaParsed?.message_type ?? 'question',
          topic_category: metaParsed?.topic_category ?? null,
          created_at: metaParsed?.created_at ?? new Date().toISOString(),
        };

        setMessages((prev) => {
          // Replace optimistic user with stable id if the server provided one,
          // and append the agent message.
          const next = prev.map((m) =>
            m.id === optimisticUserId
              ? {
                  ...m,
                  id: metaParsed?.user_message_id ?? m.id,
                }
              : m
          );
          next.push(agentMessage);
          return next;
        });

        if (metaParsed) {
          setExtracted(metaParsed.extracted ?? EMPTY_EXTRACTED);
          setTopicsCovered(metaParsed.topics_covered ?? []);
          setExchangeCount(metaParsed.exchange_count ?? exchangeCount + 1);
          setIsClosing(metaParsed.is_closing);
        } else {
          setExchangeCount((c) => c + 1);
        }

        setStreamingText(null);
        setStreamingMeta(null);

        // Reply complete: brief "speaking" state then return to listening.
        setAgentState('speaking');
        speakingTimerRef.current = setTimeout(() => {
          setAgentState('listening');
          speakingTimerRef.current = null;
        }, 1100);
      } catch (err) {
        console.error(err);
        setError("Couldn't send that just now. Please try again.");
        setStreamingText(null);
        setAgentState('listening');
      } finally {
        setSending(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [audit.id, member.id, sending, isClosing]
  );

  // ----- Non-streaming fallback -----
  const sendNonStreaming = useCallback(
    async (text: string, optimisticUserId: string) => {
      const res = await fetch('/api/interview/message', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          audit_id: audit.id,
          team_member_id: member.id,
          user_message: text,
        }),
      });
      if (!res.ok) {
        const txt = await res.text();
        throw new Error(`message failed (${res.status}): ${txt}`);
      }
      const data = (await res.json()) as {
        agent_message: string;
        agent_message_id: string;
        user_message_id?: string;
        created_at: string;
        is_closing: boolean;
        exchange_count: number;
        topics_covered: TopicCategory[];
        extracted: ExtractedData;
        message_type: InterviewMessage['message_type'];
        topic_category: TopicCategory | null;
      };

      const agentMessage: InterviewMessage = {
        id: data.agent_message_id,
        audit_id: audit.id,
        team_member_id: member.id,
        role: 'agent',
        content: data.agent_message,
        message_type: data.message_type ?? 'question',
        topic_category: data.topic_category ?? null,
        created_at: data.created_at,
      };

      setMessages((prev) => {
        const next = prev.map((m) =>
          m.id === optimisticUserId && data.user_message_id
            ? { ...m, id: data.user_message_id }
            : m
        );
        next.push(agentMessage);
        return next;
      });

      setExtracted(data.extracted ?? EMPTY_EXTRACTED);
      setTopicsCovered(data.topics_covered ?? []);
      setExchangeCount(data.exchange_count ?? exchangeCount + 1);
      setIsClosing(data.is_closing);
      setStreamingText(null);
      setSending(false);

      // Skip the composing transition (we never streamed) and land on
      // speaking briefly before returning to listening.
      setAgentState('speaking');
      if (speakingTimerRef.current) clearTimeout(speakingTimerRef.current);
      speakingTimerRef.current = setTimeout(() => {
        setAgentState('listening');
        speakingTimerRef.current = null;
      }, 1100);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [audit.id, member.id, exchangeCount]
  );

  // ----- Send handlers -----
  const onSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      void sendMessage(input);
    },
    [input, sendMessage]
  );

  const onKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        void sendMessage(input);
      }
    },
    [input, sendMessage]
  );

  const onAutoSelect = useCallback(
    (text: string) => {
      setAutoIndex((i) => i + 1);
      void sendMessage(text);
    },
    [sendMessage]
  );

  // ----- Render -----
  const dashboardHref = `/audit/${audit.id}`;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px] xl:grid-cols-[1fr_360px]">
      {/* Chat column */}
      <div className="flex flex-col rounded-card border border-hourglass-border bg-white shadow-card overflow-hidden min-h-[70vh] max-h-[calc(100vh-7.5rem)]">
        {/* Top bar */}
        <header className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-hourglass-border-soft bg-white/95 backdrop-blur-sm">
          <Link
            href={dashboardHref}
            className={cn(
              'inline-flex items-center gap-1.5 text-[13px] font-medium text-hourglass-muted',
              'hover:text-hourglass-black transition-colors',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hourglass-green/40 rounded-md px-1 py-0.5'
            )}
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2.2} />
            Back to dashboard
          </Link>
          <div className="hidden sm:flex items-center gap-2.5">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-hourglass-green-light text-hourglass-green">
              <Hourglass className="h-3.5 w-3.5" strokeWidth={2.2} />
            </span>
            <div className="flex flex-col leading-tight">
              <span className="text-[13px] font-medium text-hourglass-black">
                Live interview with {member.name.split(' ')[0]}
              </span>
              <span className="text-[11px] text-hourglass-muted">
                {member.role}
                {member.department ? ` · ${member.department}` : ''}
              </span>
            </div>
          </div>
          {isClosing ? (
            <Badge tone="green" size="md">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-hourglass-green" />
              Wrapped up
            </Badge>
          ) : (
            <div className="hidden md:flex items-center gap-2 min-w-[120px]">
              <span className="text-[11px] uppercase tracking-[0.12em] text-hourglass-muted font-medium">
                Progress
              </span>
              <div className="flex-1">
                <ProgressBar
                  value={progressPct}
                  tone="amber"
                  size="sm"
                />
              </div>
            </div>
          )}
        </header>

        {/* Messages */}
        <div
          ref={scrollRef}
          className={cn(
            'flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-5',
            'bg-gradient-to-b from-hourglass-bg/40 to-white'
          )}
        >
          {messages.length === 0 && bootstrapping && (
            <div className="flex flex-col items-center justify-center py-10 text-center gap-3">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-hourglass-green-light text-hourglass-green">
                <Loader2 className="h-5 w-5 animate-spin" strokeWidth={2.2} />
              </span>
              <p className="text-[14px] text-hourglass-muted">
                Warming up the audit agent...
              </p>
            </div>
          )}

          {messages.map((m) => (
            <ChatMessage
              key={m.id}
              role={m.role}
              content={m.content}
              memberName={member.name}
              timestamp={m.created_at}
              message_type={m.message_type}
              topic_category={m.topic_category}
            />
          ))}

          {/* In-flight streaming bubble */}
          {streamingText !== null && streamingText.length > 0 && (
            <ChatMessage
              key="__streaming"
              role="agent"
              content={streamingText}
              memberName={member.name}
              timestamp={null}
              message_type={streamingMeta?.message_type ?? null}
              topic_category={streamingMeta?.topic_category ?? null}
              isStreaming
            />
          )}

          {sending && (streamingText === null || streamingText.length === 0) && (
            <TypingIndicator />
          )}

          {error && (
            <div
              role="alert"
              className="rounded-card border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700"
            >
              {error}
            </div>
          )}
        </div>

        {/* Closing banner */}
        {isClosing && (
          <div className="border-t border-hourglass-border-soft bg-hourglass-green-light/60 px-5 py-3 flex items-center gap-2.5">
            <Sparkles className="h-4 w-4 text-hourglass-green" strokeWidth={2.2} />
            <p className="text-[13px] text-hourglass-body">
              Interview wrapped. The analyser will now fold {member.name.split(' ')[0]}
              &apos;s answers into the audit report.
            </p>
            <Link
              href={dashboardHref}
              className="ml-auto text-[13px] font-medium text-hourglass-green hover:text-hourglass-green-hover"
            >
              View dashboard
            </Link>
          </div>
        )}

        {/* Input */}
        {!isClosing && (
          <form
            onSubmit={onSubmit}
            className="border-t border-hourglass-border-soft bg-white px-4 sm:px-5 py-3"
          >
            {showAutoPanel && (
              <AutoRespondPanel
                responses={autoResponses!}
                index={autoIndex}
                disabled={inputDisabled}
                onSelect={onAutoSelect}
              />
            )}
            <div className="flex items-end gap-2">
              <div
                className={cn(
                  'flex-1 rounded-2xl border bg-white transition-all',
                  'focus-within:ring-2 focus-within:ring-hourglass-green/15 focus-within:border-hourglass-green/60',
                  voiceListening
                    ? 'border-hourglass-green/60 ring-2 ring-hourglass-green/15'
                    : 'border-hourglass-border'
                )}
              >
                <textarea
                  ref={textareaRef}
                  rows={1}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={onKeyDown}
                  disabled={inputDisabled}
                  placeholder={
                    bootstrapping
                      ? 'Hold on, the agent is opening the conversation...'
                      : voiceListening
                        ? 'Listening… speak naturally.'
                        : `Reply as ${member.name.split(' ')[0]}... (Enter to send, Shift+Enter for newline)`
                  }
                  className={cn(
                    'block w-full resize-none bg-transparent px-4 py-3 text-[14.5px] leading-relaxed',
                    'placeholder:text-hourglass-muted text-hourglass-black',
                    'focus:outline-none disabled:opacity-60 disabled:cursor-not-allowed'
                  )}
                />
              </div>
              <VoiceInput
                disabled={inputDisabled}
                onListening={(active) => setVoiceListening(active)}
                onTranscript={(text) => setInput(text)}
              />
              <button
                type="submit"
                disabled={inputDisabled || !input.trim()}
                className={cn(
                  'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full',
                  'bg-hourglass-green text-white shadow-green-glow',
                  'transition-all duration-200 hover:bg-hourglass-green-hover hover:-translate-y-px',
                  'disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:translate-y-0',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hourglass-green/40 focus-visible:ring-offset-2 focus-visible:ring-offset-white'
                )}
                aria-label="Send message"
              >
                {sending ? (
                  <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2.4} />
                ) : (
                  <Send className="h-4 w-4" strokeWidth={2.4} />
                )}
              </button>
            </div>
            <p className="mt-2 text-[11px] text-hourglass-muted">
              {bootstrapping
                ? 'The agent is thinking...'
                : sending
                  ? 'Agent is composing a reply...'
                  : 'The agent listens, asks one question at a time, and never gives advice during the interview.'}
            </p>
          </form>
        )}
      </div>

      {/* Sidebar */}
      <InterviewStatus
        member={member}
        exchangeCount={exchangeCount}
        topicsCovered={topicsCovered}
        extracted={extracted}
        isClosing={isClosing}
        startedAt={member.interview_started_at}
        agentState={agentState}
        className="hidden lg:flex"
      />
    </div>
  );
}
