import { NextResponse } from 'next/server';
import { runIncrementalAnalysis } from '@/lib/audit-pipeline';

export async function POST(req: Request) {
  let body: { audit_id?: string };
  try {
    body = (await req.json()) as { audit_id?: string };
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON body' }, { status: 400 });
  }

  if (!body.audit_id) {
    return NextResponse.json({ ok: false, error: 'audit_id is required' }, { status: 400 });
  }

  try {
    const { workflows, patterns } = await runIncrementalAnalysis(body.audit_id);
    return NextResponse.json({ ok: true, workflows, patterns });
  } catch (err) {
    console.error('[api/analyze] failed:', err);
    return NextResponse.json(
      { ok: false, error: (err as Error).message ?? 'Failed to run analysis' },
      { status: 500 }
    );
  }
}
