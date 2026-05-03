import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { generateAgentReply } from '@/lib/interview-engine';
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

const FALLBACK_AGENT_REPLY =
  "I lost my train of thought there for a moment. Could you say that again? I want to make sure I capture it properly.";

const RATE_LIMIT = { max: 30, windowMs: 60_000 };

export async function POST(req: NextRequest) {
  const limit = rateLimit(req, 'interview:message', RATE_LIMIT);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many messages — slow down for a moment.' },
      { status: 429, headers: rateLimitHeaders(limit, RATE_LIMIT.max) }
    );
  }

  let body: Partial<InterviewMessageRequest>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const auditId = body.audit_id?.trim();
  const memberId = body.team_member_id?.trim();
  const userMessage = body.user_message?.trim();

  if (!auditId || !memberId || !userMessage) {
    return NextResponse.json(
      { error: 'audit_id, team_member_id, and user_message are required' },
      { status: 400 }
    );
  }
  if (userMessage.length > 4000) {
    return NextResponse.json(
      { error: 'Message too long (max 4000 chars).' },
      { status: 400 }
    );
  }

  try {
    const [audit, member] = await Promise.all([
      getAudit(auditId),
      getTeamMember(memberId),
    ]);
    if (!audit) {
      return NextResponse.json({ error: 'Audit not found' }, { status: 404 });
    }
    if (!member || member.audit_id !== auditId) {
      return NextResponse.json({ error: 'Team member not found' }, { status: 404 });
    }

    if (member.interview_status === 'pending') {
      await updateMemberStatus(memberId, 'in_progress');
    }

    // 1. Persist the user message FIRST so a later failure doesn't lose it.
    const userMsg = await addMessage({
      audit_id: auditId,
      team_member_id: memberId,
      role: 'user',
      content: userMessage,
      message_type: 'answer',
    });

    // 2. Build full history (now includes the user message).
    const history = await getMessages(memberId);

    // 3. Generate agent reply.
    let agentReply;
    try {
      agentReply = await generateAgentReply({ audit, member, history });
    } catch (engineErr) {
      console.error('[api/interview/message] engine error:', engineErr);
      agentReply = {
        message: FALLBACK_AGENT_REPLY,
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
        message_type: 'follow_up' as const,
        topic_category: null,
      };
    }

    // 4. Persist the agent reply.
    const agentMsg = await addMessage({
      audit_id: auditId,
      team_member_id: memberId,
      role: 'agent',
      content: agentReply.message,
      message_type: agentReply.message_type ?? 'question',
      topic_category: agentReply.topic_category ?? undefined,
    });

    // 5. If closing, mark interview complete.
    if (agentReply.is_closing) {
      await updateMemberStatus(memberId, 'completed');
    }

    // 6. Best-effort dashboard refresh.
    try {
      revalidatePath(`/audit/${auditId}`);
    } catch {
      /* noop */
    }

    return NextResponse.json(
      {
        agent_message: agentReply.message,
        agent_message_id: agentMsg.id,
        user_message_id: userMsg.id,
        created_at: agentMsg.created_at,
        is_closing: agentReply.is_closing,
        exchange_count: agentReply.exchange_count,
        topics_covered: agentReply.topics_covered,
        extracted: agentReply.extracted,
        message_type: agentReply.message_type,
        topic_category: agentReply.topic_category,
      },
      { status: 200 }
    );
  } catch (err) {
    console.error('[api/interview/message] error:', err);
    return NextResponse.json(
      {
        error: 'Could not send the message.',
        detail: err instanceof Error ? err.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
