/**
 * Per-member invitation API.
 *
 * GET  /api/audit/:auditId/invite/:memberId
 *   Returns the team member, ensuring they have an invitation_token, plus a
 *   shareable invitation URL the operator can paste into an email.
 *
 * POST /api/audit/:auditId/invite/:memberId   { regenerate: true }
 *   Rotates the invitation token (invalidates the previous URL).
 *
 * No actual email is sent — the operator copy/pastes the URL or wires it
 * into a mailto: link in the UI.
 */

import { NextResponse } from 'next/server';
import {
  ensureInvitationToken,
  getTeamMember,
  regenerateInvitationToken,
} from '@/lib/store';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function originFrom(req: Request): string {
  // Honour proxy headers when running behind Vercel / a reverse proxy, then
  // fall back to req.url's origin.
  const url = new URL(req.url);
  const xfHost = req.headers.get('x-forwarded-host');
  const xfProto = req.headers.get('x-forwarded-proto');
  if (xfHost) {
    const proto = xfProto || url.protocol.replace(':', '') || 'https';
    return `${proto}://${xfHost}`;
  }
  return url.origin;
}

function buildInvitationUrl(req: Request, token: string): string {
  return `${originFrom(req)}/interview/${token}`;
}

export async function GET(
  req: Request,
  ctx: { params: Promise<{ auditId: string; memberId: string }> }
) {
  const { auditId, memberId } = await ctx.params;
  if (!UUID_RE.test(auditId) || !UUID_RE.test(memberId)) {
    return NextResponse.json(
      { ok: false, error: 'Invalid auditId or memberId' },
      { status: 400 }
    );
  }

  const member = await getTeamMember(memberId);
  if (!member || member.audit_id !== auditId) {
    return NextResponse.json(
      { ok: false, error: 'Team member not found' },
      { status: 404 }
    );
  }

  const token = await ensureInvitationToken(memberId);
  if (!token) {
    return NextResponse.json(
      { ok: false, error: 'Could not generate invitation token' },
      { status: 500 }
    );
  }

  const refreshed = await getTeamMember(memberId);
  return NextResponse.json({
    ok: true,
    member: refreshed ?? { ...member, invitation_token: token },
    invitation_url: buildInvitationUrl(req, token),
  });
}

export async function POST(
  req: Request,
  ctx: { params: Promise<{ auditId: string; memberId: string }> }
) {
  const { auditId, memberId } = await ctx.params;
  if (!UUID_RE.test(auditId) || !UUID_RE.test(memberId)) {
    return NextResponse.json(
      { ok: false, error: 'Invalid auditId or memberId' },
      { status: 400 }
    );
  }

  let body: { regenerate?: boolean } = {};
  try {
    body = (await req.json()) as { regenerate?: boolean };
  } catch {
    // Body is optional — fall through with defaults.
  }

  const member = await getTeamMember(memberId);
  if (!member || member.audit_id !== auditId) {
    return NextResponse.json(
      { ok: false, error: 'Team member not found' },
      { status: 404 }
    );
  }

  let token: string | null;
  if (body.regenerate) {
    token = await regenerateInvitationToken(memberId);
  } else {
    token = await ensureInvitationToken(memberId);
  }

  if (!token) {
    return NextResponse.json(
      { ok: false, error: 'Could not generate invitation token' },
      { status: 500 }
    );
  }

  const refreshed = await getTeamMember(memberId);
  return NextResponse.json({
    ok: true,
    member: refreshed ?? { ...member, invitation_token: token },
    invitation_url: buildInvitationUrl(req, token),
    regenerated: Boolean(body.regenerate),
  });
}
