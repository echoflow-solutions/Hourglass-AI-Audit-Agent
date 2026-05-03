import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { generateAgentReply } from '@/lib/interview-engine';
import {
  addMessage,
  getAudit,
  getMessages,
  getTeamMember,
  updateMemberStatus,
} from '@/lib/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface StartBody {
  audit_id?: string;
  team_member_id?: string;
}

export async function POST(req: NextRequest) {
  let body: StartBody;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const auditId = body.audit_id?.trim();
  const memberId = body.team_member_id?.trim();
  if (!auditId || !memberId) {
    return NextResponse.json(
      { error: 'audit_id and team_member_id are required' },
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

    const existing = await getMessages(memberId);
    const hasAgentMessage = existing.some((m) => m.role === 'agent');

    let messages = existing;

    if (!hasAgentMessage) {
      // Generate the warm greeting and persist it.
      const reply = await generateAgentReply({ audit, member, history: [] });
      const stored = await addMessage({
        audit_id: auditId,
        team_member_id: memberId,
        role: 'agent',
        content: reply.message,
        message_type: reply.message_type ?? 'greeting',
        topic_category: reply.topic_category ?? 'general',
      });
      messages = [...existing, stored];
    }

    if (member.interview_status === 'pending') {
      await updateMemberStatus(memberId, 'in_progress');
    }

    // Best-effort dashboard refresh so progress reflects the new in-progress status.
    try {
      revalidatePath(`/audit/${auditId}`);
    } catch {
      /* noop in route handler context */
    }

    const refreshedMember = await getTeamMember(memberId);

    return NextResponse.json(
      {
        ok: true,
        audit,
        member: refreshedMember ?? member,
        messages,
      },
      { status: 200 }
    );
  } catch (err) {
    console.error('[api/interview/start] error:', err);
    return NextResponse.json(
      {
        error: 'Could not start the interview.',
        detail: err instanceof Error ? err.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
