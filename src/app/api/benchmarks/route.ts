/**
 * GET /api/benchmarks
 *
 * Aggregate stats across all audits — used by the dashboard's
 * BenchmarksWidget so a viewing operator can see how their audit compares
 * to the broader population of audits in the system.
 *
 * Query params:
 *   ?industry=<string>       Restrict to audits with a matching industry.
 *   ?team_size=<size>        Restrict to audits with a matching team size.
 *
 * Cached in process for 60 seconds per (industry, team_size) tuple.
 */

import { NextResponse } from 'next/server';
import { getSupabaseAdmin, isSupabaseConfigured } from '@/lib/supabase';
import {
  getPatterns,
  getReport,
  getWorkflows,
  listAudits,
} from '@/lib/store';
import type {
  Audit,
  AuditReport,
  BenchmarkPatternType,
  BenchmarksResponse,
  Pattern,
  PatternType,
} from '@/types';

const CACHE_TTL_MS = 60_000;

const VALID_TEAM_SIZES = new Set(['1-5', '6-20', '21-50', '50+']);

interface CacheEntry {
  expiresAt: number;
  payload: BenchmarksResponse;
}

const globalRef = globalThis as unknown as {
  __benchmarksCache?: Map<string, CacheEntry>;
};

function getCache(): Map<string, CacheEntry> {
  if (!globalRef.__benchmarksCache) {
    globalRef.__benchmarksCache = new Map();
  }
  return globalRef.__benchmarksCache;
}

interface AuditAggregate {
  audits: Audit[];
  reports: AuditReport[];
  workflowsCount: number;
  patternTypeCounts: Map<PatternType, number>;
}

async function aggregateFromSupabase(
  industry?: string,
  teamSize?: string
): Promise<AuditAggregate | null> {
  const supa = getSupabaseAdmin();
  if (!supa) return null;

  let auditQuery = supa.from('audits').select('*');
  if (industry) auditQuery = auditQuery.eq('industry', industry);
  if (teamSize) auditQuery = auditQuery.eq('team_size', teamSize);
  const { data: audits, error: auditErr } = await auditQuery;
  if (auditErr) {
    console.error('[api/benchmarks] supabase audits error:', auditErr);
    return null;
  }
  const auditList = (audits as Audit[] | null) ?? [];
  if (auditList.length === 0) {
    return {
      audits: [],
      reports: [],
      workflowsCount: 0,
      patternTypeCounts: new Map(),
    };
  }

  const auditIds = auditList.map((a) => a.id);

  const [{ data: reports }, { data: workflows }, { data: patterns }] = await Promise.all([
    supa.from('audit_reports').select('*').in('audit_id', auditIds),
    supa.from('workflows').select('audit_id').in('audit_id', auditIds),
    supa.from('patterns').select('audit_id, pattern_type').in('audit_id', auditIds),
  ]);

  const patternTypeCounts = new Map<PatternType, number>();
  for (const p of (patterns as Array<{ pattern_type: PatternType }> | null) ?? []) {
    if (!p.pattern_type) continue;
    patternTypeCounts.set(p.pattern_type, (patternTypeCounts.get(p.pattern_type) ?? 0) + 1);
  }

  return {
    audits: auditList,
    reports: (reports as AuditReport[] | null) ?? [],
    workflowsCount: ((workflows as Array<unknown> | null) ?? []).length,
    patternTypeCounts,
  };
}

async function aggregateFromMemory(
  industry?: string,
  teamSize?: string
): Promise<AuditAggregate> {
  const allAudits = await listAudits();
  const filtered = allAudits.filter((a) => {
    if (industry && a.industry !== industry) return false;
    if (teamSize && a.team_size !== teamSize) return false;
    return true;
  });

  const reports: AuditReport[] = [];
  let workflowsCount = 0;
  const patternTypeCounts = new Map<PatternType, number>();

  for (const audit of filtered) {
    const [report, workflows, patterns] = await Promise.all([
      getReport(audit.id),
      getWorkflows(audit.id),
      getPatterns(audit.id),
    ]);
    if (report) reports.push(report);
    workflowsCount += workflows.length;
    for (const p of patterns as Pattern[]) {
      if (!p.pattern_type) continue;
      patternTypeCounts.set(p.pattern_type, (patternTypeCounts.get(p.pattern_type) ?? 0) + 1);
    }
  }

  return { audits: filtered, reports, workflowsCount, patternTypeCounts };
}

function average(nums: number[]): number {
  if (nums.length === 0) return 0;
  const total = nums.reduce((a, b) => a + b, 0);
  return total / nums.length;
}

function buildResponse(
  agg: AuditAggregate,
  filter: { industry?: string; team_size?: string }
): BenchmarksResponse {
  const auditsCount = agg.audits.length;
  const weeklyHours = agg.reports.map((r) => Number(r.total_estimated_weekly_hours) || 0);
  const annualSavings = agg.reports.map((r) => Number(r.total_estimated_annual_savings) || 0);
  const workflowsCounts = agg.reports.map((r) => Number(r.total_workflows_identified) || 0);

  // "avg_score" — average of report-level recommendation ROIs as a proxy.
  // We average top_recommendations[].roi_percentage across reports when present.
  const scores: number[] = [];
  for (const report of agg.reports) {
    const recs = report.top_recommendations ?? [];
    if (recs.length === 0) continue;
    const meanRoi = recs.reduce((sum, r) => sum + (Number(r.roi_percentage) || 0), 0) / recs.length;
    scores.push(meanRoi);
  }

  const topPatternTypes: BenchmarkPatternType[] = Array.from(agg.patternTypeCounts.entries())
    .map(([type, count]) => ({ type, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const filterOut: Record<string, string> = {};
  if (filter.industry) filterOut.industry = filter.industry;
  if (filter.team_size) filterOut.team_size = filter.team_size;

  return {
    count: auditsCount,
    avg_weekly_hours_saved: Number(average(weeklyHours).toFixed(1)),
    avg_annual_savings: Math.round(average(annualSavings)),
    avg_workflows_count: Number(
      average(
        workflowsCounts.length ? workflowsCounts : [agg.workflowsCount / Math.max(1, auditsCount)]
      ).toFixed(1)
    ),
    avg_score: Number(average(scores).toFixed(1)),
    top_pattern_types: topPatternTypes,
    ...(Object.keys(filterOut).length > 0 ? { filter: filterOut } : {}),
  };
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const industry = url.searchParams.get('industry')?.trim() || undefined;
  const teamSizeRaw = url.searchParams.get('team_size')?.trim() || undefined;
  const teamSize =
    teamSizeRaw && VALID_TEAM_SIZES.has(teamSizeRaw) ? teamSizeRaw : undefined;

  if (teamSizeRaw && !teamSize) {
    return NextResponse.json(
      {
        ok: false,
        error: `team_size must be one of: ${Array.from(VALID_TEAM_SIZES).join(', ')}`,
      },
      { status: 400 }
    );
  }

  if (industry && industry.length > 200) {
    return NextResponse.json(
      { ok: false, error: 'industry filter is too long' },
      { status: 400 }
    );
  }

  const cacheKey = `i=${industry ?? ''}|t=${teamSize ?? ''}`;
  const cache = getCache();
  const hit = cache.get(cacheKey);
  if (hit && hit.expiresAt > Date.now()) {
    return NextResponse.json({ ok: true, ...hit.payload, cached: true });
  }

  try {
    const agg = isSupabaseConfigured
      ? (await aggregateFromSupabase(industry, teamSize)) ??
        (await aggregateFromMemory(industry, teamSize))
      : await aggregateFromMemory(industry, teamSize);

    const payload = buildResponse(agg, { industry, team_size: teamSize });
    cache.set(cacheKey, { payload, expiresAt: Date.now() + CACHE_TTL_MS });

    return NextResponse.json({ ok: true, ...payload, cached: false });
  } catch (err) {
    console.error('[api/benchmarks] failed:', err);
    return NextResponse.json(
      { ok: false, error: (err as Error).message ?? 'Failed to compute benchmarks' },
      { status: 500 }
    );
  }
}
