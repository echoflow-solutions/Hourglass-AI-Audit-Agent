/**
 * Orchestration helper: load → extract workflows → analyse patterns →
 * generate report → persist → return.
 *
 * This is the single entry-point used by the report-generation API route and
 * by the dashboard's "live insight" updates.
 */

import {
  clearPatternsForAudit,
  clearWorkflowsForAudit,
  getAudit,
  getMessages,
  getTeamMembers,
  saveReport,
  updateAuditStatus,
  upsertPatterns,
  upsertWorkflows,
} from './store';
import { extractWorkflowsFromInterviews } from './workflow-mapper';
import { analyzePatterns } from './analyzer';
import { generateReport } from './report-generator';
import type { AuditReport, InterviewMessage, Pattern, Workflow } from '@/types';

export interface FullAnalysisResult {
  report: AuditReport;
  workflows: Workflow[];
  patterns: Pattern[];
}

/**
 * Run the full audit pipeline for a given audit ID.
 * Throws if the audit cannot be loaded.
 */
export async function runFullAnalysis(auditId: string): Promise<FullAnalysisResult> {
  const audit = await getAudit(auditId);
  if (!audit) {
    throw new Error(`Audit ${auditId} not found`);
  }

  // Mark the audit as analysing while we work.
  await updateAuditStatus(auditId, 'analyzing');

  const members = await getTeamMembers(auditId);
  const messagesByMember = await collectMessages(members.map((m) => m.id));

  // Clear any stale workflows / patterns from a previous (possibly failed)
  // run. Without this the upsert-by-id operations below would simply append,
  // accumulating duplicates across retries instead of producing a clean
  // replacement set.
  await clearWorkflowsForAudit(auditId);
  await clearPatternsForAudit(auditId);

  // 1. Workflows
  const workflows = await extractWorkflowsFromInterviews({ audit, members, messagesByMember });
  await upsertWorkflows(workflows);

  // 2. Patterns
  const patterns = await analyzePatterns({ audit, members, messagesByMember, workflows });
  await upsertPatterns(patterns);

  // 3. Report (saveReport flips status to 'complete' on Supabase; do the same in demo)
  const report = await generateReport({ audit, members, workflows, patterns });
  await saveReport(report);
  await updateAuditStatus(auditId, 'complete');

  return { report, workflows, patterns };
}

/**
 * Run only workflow extraction + pattern analysis (no report). Useful for the
 * dashboard's incremental insight updates while interviews are still running.
 */
export async function runIncrementalAnalysis(
  auditId: string
): Promise<{ workflows: Workflow[]; patterns: Pattern[] }> {
  const audit = await getAudit(auditId);
  if (!audit) throw new Error(`Audit ${auditId} not found`);

  const members = await getTeamMembers(auditId);
  const messagesByMember = await collectMessages(members.map((m) => m.id));

  const workflows = await extractWorkflowsFromInterviews({ audit, members, messagesByMember });
  await upsertWorkflows(workflows);

  const patterns = await analyzePatterns({ audit, members, messagesByMember, workflows });
  await upsertPatterns(patterns);

  return { workflows, patterns };
}

async function collectMessages(memberIds: string[]): Promise<Record<string, InterviewMessage[]>> {
  const map: Record<string, InterviewMessage[]> = {};
  await Promise.all(
    memberIds.map(async (id) => {
      map[id] = await getMessages(id);
    })
  );
  return map;
}
