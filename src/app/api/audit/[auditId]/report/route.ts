/**
 * Audit report API.
 *
 * GET  /api/audit/:auditId/report — fetch the saved report.
 * POST /api/audit/:auditId/report — trigger the full analysis pipeline.
 *
 * The POST path is rate-limited to 3/min/IP because each call kicks off
 * Claude-backed extraction + analysis and is the most expensive endpoint.
 */

import { NextRequest, NextResponse } from 'next/server';
import { getReport } from '@/lib/store';
import { rateLimit, rateLimitHeaders } from '@/lib/rate-limit';
import { runFullAnalysis } from '@/lib/audit-pipeline';

const RATE_LIMIT = { max: 3, windowMs: 60_000 };

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ auditId: string }> }
) {
  const { auditId } = await ctx.params;
  const report = await getReport(auditId);
  if (!report) {
    return NextResponse.json({ ok: false, error: 'No report found' }, { status: 404 });
  }
  return NextResponse.json({ ok: true, report });
}

export async function POST(
  req: NextRequest,
  ctx: { params: Promise<{ auditId: string }> }
) {
  const limit = rateLimit(req, 'audit:report', RATE_LIMIT);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        ok: false,
        error: 'Report generation is rate-limited; please wait a moment.',
      },
      { status: 429, headers: rateLimitHeaders(limit, RATE_LIMIT.max) }
    );
  }

  const { auditId } = await ctx.params;
  const url = new URL(req.url);
  const force = url.searchParams.get('force') === 'true';

  if (!force) {
    const existing = await getReport(auditId);
    if (existing) {
      return NextResponse.json({ ok: true, report: existing, regenerated: false });
    }
  }

  try {
    const { report } = await runFullAnalysis(auditId);
    return NextResponse.json({ ok: true, report, regenerated: true });
  } catch (err) {
    console.error('[api/audit/:id/report] failed:', err);
    return NextResponse.json(
      { ok: false, error: (err as Error).message ?? 'Failed to generate report' },
      { status: 500 }
    );
  }
}
