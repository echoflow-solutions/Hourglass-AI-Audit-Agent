/**
 * Audit detail API.
 *
 * GET    /api/audit/:auditId  — hydrated audit with members, workflows, etc.
 * PATCH  /api/audit/:auditId  — edit a whitelisted set of audit fields.
 * DELETE /api/audit/:auditId  — delete an audit (cascades). Demo audit is protected.
 */

import { NextResponse } from 'next/server';
import {
  deleteAudit,
  getAuditWithMembers,
  isDemoAudit,
  updateAudit,
  type UpdateAuditPatch,
} from '@/lib/store';
import type { TeamSize } from '@/types';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ALLOWED_TEAM_SIZES: TeamSize[] = ['1-5', '6-20', '21-50', '50+'];

const MAX_NAME = 200;
const MAX_DESCRIPTION = 4000;
const MAX_INDUSTRY = 200;

function badRequest(message: string) {
  return NextResponse.json({ ok: false, error: message }, { status: 400 });
}

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ auditId: string }> }
) {
  const { auditId } = await ctx.params;
  if (!UUID_RE.test(auditId)) {
    return badRequest('Invalid auditId');
  }
  const audit = await getAuditWithMembers(auditId);
  if (!audit) {
    return NextResponse.json({ ok: false, error: 'Audit not found' }, { status: 404 });
  }
  return NextResponse.json({ ok: true, audit });
}

export async function PATCH(
  req: Request,
  ctx: { params: Promise<{ auditId: string }> }
) {
  const { auditId } = await ctx.params;
  if (!UUID_RE.test(auditId)) {
    return badRequest('Invalid auditId');
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return badRequest('Invalid JSON body');
  }

  const patch: UpdateAuditPatch = {};

  if ('company_name' in body) {
    const v = body.company_name;
    if (typeof v !== 'string' || v.trim().length === 0) {
      return badRequest('company_name must be a non-empty string');
    }
    if (v.length > MAX_NAME) {
      return badRequest(`company_name too long (max ${MAX_NAME} chars)`);
    }
    patch.company_name = v.trim();
  }

  if ('company_description' in body) {
    const v = body.company_description;
    if (v === null || v === '') {
      patch.company_description = null;
    } else if (typeof v === 'string') {
      if (v.length > MAX_DESCRIPTION) {
        return badRequest(`company_description too long (max ${MAX_DESCRIPTION} chars)`);
      }
      patch.company_description = v;
    } else {
      return badRequest('company_description must be a string or null');
    }
  }

  if ('industry' in body) {
    const v = body.industry;
    if (v === null || v === '') {
      patch.industry = null;
    } else if (typeof v === 'string') {
      if (v.length > MAX_INDUSTRY) {
        return badRequest(`industry too long (max ${MAX_INDUSTRY} chars)`);
      }
      patch.industry = v.trim();
    } else {
      return badRequest('industry must be a string or null');
    }
  }

  if ('team_size' in body) {
    const v = body.team_size;
    if (v === null) {
      patch.team_size = null;
    } else if (typeof v === 'string' && (ALLOWED_TEAM_SIZES as string[]).includes(v)) {
      patch.team_size = v as TeamSize;
    } else {
      return badRequest(
        `team_size must be one of: ${ALLOWED_TEAM_SIZES.join(', ')}`
      );
    }
  }

  if (Object.keys(patch).length === 0) {
    return badRequest('No editable fields supplied');
  }

  try {
    const audit = await updateAudit(auditId, patch);
    if (!audit) {
      return NextResponse.json({ ok: false, error: 'Audit not found' }, { status: 404 });
    }
    return NextResponse.json({ ok: true, audit });
  } catch (err) {
    console.error('[api/audit/:id PATCH] failed:', err);
    return NextResponse.json(
      { ok: false, error: (err as Error).message ?? 'Failed to update audit' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  ctx: { params: Promise<{ auditId: string }> }
) {
  const { auditId } = await ctx.params;
  if (!UUID_RE.test(auditId)) {
    return badRequest('Invalid auditId');
  }

  if (isDemoAudit(auditId)) {
    return NextResponse.json(
      { ok: false, error: 'The demo audit cannot be deleted.' },
      { status: 403 }
    );
  }

  try {
    const ok = await deleteAudit(auditId);
    if (!ok) {
      return NextResponse.json(
        { ok: false, error: 'Audit not found or could not be deleted' },
        { status: 404 }
      );
    }
    return NextResponse.json({ ok: true, deleted: auditId });
  } catch (err) {
    console.error('[api/audit/:id DELETE] failed:', err);
    return NextResponse.json(
      { ok: false, error: (err as Error).message ?? 'Failed to delete audit' },
      { status: 500 }
    );
  }
}
