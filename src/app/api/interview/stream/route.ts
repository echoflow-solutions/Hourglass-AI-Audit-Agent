import { NextRequest } from 'next/server';
import { revalidatePath } from 'next/cache';
import { generateAgentReplyStream } from '@/lib/interview-engine';
import { rateLimit, rateLimitHeaders } from '@/lib/rate-limit';
import {
  addMessage,
  getAudit,
  getMessages,
  getTeamMember,
  updateMemberStatus,
} from '@/lib/store';
import type { InterviewMessageRequest } from '@/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const RATE_LIMIT = { max: 30, windowMs: 60_000 };

/**
 * Streaming interview endpoint.
 *
 * Wire format (plain text response, content-type text/plain):
 *   <text deltas concatenated as Claude streams them>
 *   \n\n[[META]]<json-line>
 *
 * The trailer JSON contains:
 *   { agent_message, agent_message_id, user_message_id, exchange_count,
 *     topics_covered, extracted, is_closing, message_type, topic_category,
 *     created_at }
 *
 * The client splits on the [[META]] marker to parse the metadata at the end.
 */
export async function POST(req: NextRequest) {
  const limit = rateLimit(req, 'interview:stream', RATE_LIMIT);
  if (!limit.allowed) {
    return new Response(
      JSON.stringify({ error: 'Too many messages — slow down for a moment.' }),
      {
        status: 429,
        headers: {
          'content-type': 'application/json',
          ...rateLimitHeaders(limit, RATE_LIMIT.max),
        },
      }
    );
  }

  let body: Partial<InterviewMessageRequest>;
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON body' }), {
      status: 400,
      headers: { 'content-type': 'application/json' },
    });
  }

  const auditId = body.audit_id?.trim();
  const memberId = body.team_member_id?.trim();
  const userMessage = body.user_message?.trim();

  if (!auditId || !memberId || !userMessage) {
    return new Response(
      JSON.stringify({
        error: 'audit_id, team_member_id, and user_message are required',
      }),
      { status: 400, headers: { 'content-type': 'application/json' } }
    );
  }
  if (userMessage.length > 4000) {
    return new Response(
      JSON.stringify({ error: 'Message too long (max 4000 chars).' }),
      { status: 400, headers: { 'content-type': 'application/json' } }
    );
  }

  const [audit, member] = await Promise.all([
    getAudit(auditId),
    getTeamMember(memberId),
  ]);
  if (!audit) {
    return new Response(JSON.stringify({ error: 'Audit not found' }), {
      status: 404,
      headers: { 'content-type': 'application/json' },
    });
  }
  if (!member || member.audit_id !== auditId) {
    return new Response(JSON.stringify({ error: 'Team member not found' }), {
      status: 404,
      headers: { 'content-type': 'application/json' },
    });
  }

  if (member.interview_status === 'pending') {
    await updateMemberStatus(memberId, 'in_progress');
  }

  // Persist user message before any LLM work.
  const userMsg = await addMessage({
    audit_id: auditId,
    team_member_id: memberId,
    role: 'user',
    content: userMessage,
    message_type: 'answer',
  });
  const history = await getMessages(memberId);

  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let accumulated = '';
      let meta:
        | {
            exchange_count: number;
            topics_covered: string[];
            extracted: unknown;
            is_closing: boolean;
            message_type: string;
            topic_category: string | null;
          }
        | null = null;

      try {
        for await (const event of generateAgentReplyStream({
          audit,
          member,
          history,
        })) {
          if ('delta' in event) {
            accumulated += event.delta;
            controller.enqueue(encoder.encode(event.delta));
          } else if ('__meta' in event) {
            meta = {
              exchange_count: event.__meta.exchange_count,
              topics_covered: event.__meta.topics_covered,
              extracted: event.__meta.extracted,
              is_closing: event.__meta.is_closing,
              message_type: event.__meta.message_type,
              topic_category: event.__meta.topic_category,
            };
          }
        }
      } catch (err) {
        console.error('[api/interview/stream] engine error:', err);
        const fallback =
          "I lost my train of thought there for a moment. Could you say that again? I want to make sure I capture it properly.";
        // If we haven't streamed anything, give the user the fallback.
        if (!accumulated) {
          accumulated = fallback;
          controller.enqueue(encoder.encode(fallback));
        }
        meta = meta ?? {
          exchange_count: history.filter((m) => m.role === 'user').length,
          topics_covered: [],
          extracted: {
            tasks: [],
            tools: [],
            pain_points: [],
            handoffs: [],
            time_estimates: {},
            data_flows: [],
            errors_mentioned: [],
            wishes: [],
          },
          is_closing: false,
          message_type: 'follow_up',
          topic_category: null,
        };
      }

      const finalText = accumulated.trim() || 'Could you tell me a bit more about that?';

      // Persist the agent reply. If persistence fails, we still owe the
      // client a closing META trailer so the chat UI doesn't hang. We send
      // a synthetic agent_message_id and let the client recover naturally.
      let agentMsgId = `local_${Date.now()}`;
      let agentCreatedAt = new Date().toISOString();
      try {
        const agentMsg = await addMessage({
          audit_id: auditId,
          team_member_id: memberId,
          role: 'agent',
          content: finalText,
          message_type: (meta?.message_type as
            | 'greeting'
            | 'question'
            | 'follow_up'
            | 'answer'
            | 'summary'
            | 'closing'
            | undefined) ?? 'question',
          topic_category: (meta?.topic_category as
            | 'daily_tasks'
            | 'tools_used'
            | 'pain_points'
            | 'manual_processes'
            | 'collaboration'
            | 'data_flow'
            | 'wishlist'
            | 'errors'
            | 'general'
            | undefined) ?? undefined,
        });
        agentMsgId = agentMsg.id;
        agentCreatedAt = agentMsg.created_at;
      } catch (err) {
        // Critical: the stream already delivered the text to the user. We
        // log the persistence failure and finish the stream cleanly so the
        // user keeps the message; on next page load a small reconciliation
        // could rescue it but for now best to not crash the connection.
        console.error('[api/interview/stream] persist error (non-fatal):', err);
      }

      if (meta?.is_closing) {
        try {
          await updateMemberStatus(memberId, 'completed');
        } catch (err) {
          console.warn('[api/interview/stream] failed to mark completed:', err);
        }
      }

      try {
        revalidatePath(`/audit/${auditId}`);
      } catch {
        /* noop */
      }

      const trailer = {
        agent_message: finalText,
        agent_message_id: agentMsgId,
        user_message_id: userMsg.id,
        created_at: agentCreatedAt,
        is_closing: meta?.is_closing ?? false,
        exchange_count: meta?.exchange_count ?? 0,
        topics_covered: meta?.topics_covered ?? [],
        extracted: meta?.extracted ?? {},
        message_type: meta?.message_type ?? 'question',
        topic_category: meta?.topic_category ?? null,
      };

      controller.enqueue(encoder.encode(`\n\n[[META]]${JSON.stringify(trailer)}`));
      controller.close();
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      'content-type': 'text/plain; charset=utf-8',
      'cache-control': 'no-cache, no-store, must-revalidate',
      'x-accel-buffering': 'no',
    },
  });
}
