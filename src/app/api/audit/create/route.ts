/**
 * POST /api/audit/create
 *
 * Creates a new audit + team_members rows. Rate-limited to 5/min/IP since
 * this is the most expensive write path (creates many rows + seeds a fresh
 * share_token).
 */

import { NextRequest, NextResponse } from 'next/server';
import { createAudit } from '@/lib/store';
import { rateLimit, rateLimitHeaders } from '@/lib/rate-limit';
import type { CreateAuditRequest } from '@/types';

const RATE_LIMIT = { max: 5, windowMs: 60_000 };

export async function POST(req: NextRequest) {
  const limit = rateLimit(req, 'audit:create', RATE_LIMIT);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        ok: false,
        error: 'Too many audit creations from this IP. Try again shortly.',
      },
      { status: 429, headers: rateLimitHeaders(limit, RATE_LIMIT.max) }
    );
  }

  let body: CreateAuditRequest;
  try {
    body = (await req.json()) as CreateAuditRequest;
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON body' }, { status: 400 });
  }

  if (!body.company_name || typeof body.company_name !== 'string') {
    return NextResponse.json(
      { ok: false, error: 'company_name is required' },
      { status: 400 }
    );
  }

  if (!Array.isArray(body.team_members) || body.team_members.length === 0) {
    return NextResponse.json(
      { ok: false, error: 'team_members is required and must contain at least one entry' },
      { status: 400 }
    );
  }

  for (const member of body.team_members) {
    if (!member.name || !member.role) {
      return NextResponse.json(
        { ok: false, error: 'Each team_members entry needs name and role' },
        { status: 400 }
      );
    }
  }

  try {
    const result = await createAudit({
      company_name: body.company_name,
      company_description: body.company_description,
      industry: body.industry,
      team_size: body.team_size,
      team_members: body.team_members,
    });

    return NextResponse.json({
      ok: true,
      audit: result.audit,
      team_members: result.team_members,
    });
  } catch (err) {
    console.error('[api/audit/create] failed:', err);
    return NextResponse.json(
      { ok: false, error: (err as Error).message ?? 'Failed to create audit' },
      { status: 500 }
    );
  }
}
