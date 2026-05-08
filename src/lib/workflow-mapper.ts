/**
 * Workflow extraction from raw interview transcripts.
 *
 * Strategy:
 *   1. If Claude is configured, ask it to read every interview holistically and
 *      return a JSON array of structured workflows.
 *   2. If Claude is NOT configured (demo deployment), fall back to the
 *      pre-curated demoWorkflows so the public flow still produces a polished
 *      report.
 *   3. Either way, every workflow goes through scoring + ROI helpers so the
 *      financial fields are internally consistent.
 */

import { v4 as uuidv4 } from 'uuid';
import { claudeJSON, isClaudeConfigured, CLAUDE_MODEL } from './claude';
import {
  feasibilityFromScore,
  inferScoringFactors,
  estimateROI,
  inferHourlyRate,
  scoreWorkflow,
  type ScoringFactors,
} from './scoring';
import { demoWorkflows, DEMO_AUDIT_ID } from '@/data/demo-data';
import type {
  Audit,
  AutomationFeasibility,
  InterviewMessage,
  TeamMember,
  Workflow,
  WorkflowFrequency,
} from '@/types';

const WORKING_WEEKS_PER_YEAR = 48;
const MAX_WORKFLOWS = 12;

// Subset of Workflow that the LLM is responsible for producing.
interface WorkflowDraft {
  name: string;
  description: string;
  department: string | null;
  frequency: WorkflowFrequency;
  estimated_time_minutes: number;
  tools_involved: string[];
  people_involved: string[];
  manual_steps: string[];
  pain_points: string[];
  data_sources: string[];
  data_destinations: string[];
  mentioned_by: string[];
  automation_recommendation: string;
  scoring_factors: Partial<ScoringFactors>;
  confidence_score?: number;
}

interface ExtractWorkflowsArgs {
  audit: Audit;
  members: TeamMember[];
  messagesByMember: Record<string, InterviewMessage[]>;
}

export async function extractWorkflowsFromInterviews(
  args: ExtractWorkflowsArgs
): Promise<Workflow[]> {
  const { audit, members, messagesByMember } = args;

  // The curated demoWorkflows are tied to the seeded "Freshly Pressed" demo
  // audit. Falling back to them for any other audit would inject a coffee
  // roastery's workflows into a different company's report — far worse than
  // returning empty. So we only use the demo dataset when the audit IS the
  // demo, or as a last resort when there is genuinely no transcript at all.
  const isDemoAudit = audit.id === DEMO_AUDIT_ID;

  if (!isClaudeConfigured) {
    return isDemoAudit
      ? demoWorkflows.map((w) => ({ ...w, audit_id: audit.id }))
      : [];
  }

  // Build the corpus we ship to the model. We bundle every interview into one
  // call so the model can spot cross-person workflows and avoid duplicates.
  const transcript = buildTranscriptCorpus(members, messagesByMember);
  if (!transcript.trim()) {
    return isDemoAudit
      ? demoWorkflows.map((w) => ({ ...w, audit_id: audit.id }))
      : [];
  }

  const system = `You are a senior process-improvement analyst. You have just read interviews with ${members.length} members of ${audit.company_name}${audit.industry ? ` (${audit.industry})` : ''}. Your job is to identify the most automation-worthy workflows running through this team's day-to-day.

Output a strict JSON object with one field "workflows" containing an array of distinct workflows. Each workflow must follow this exact shape:
{
  "name": "Short, specific workflow name (e.g. 'Wholesale Order Entry from Email to Shopify')",
  "description": "1-2 sentence description of what actually happens, not what should happen.",
  "department": "Operations | Customer Experience | Finance | Sales | Marketing | etc.",
  "frequency": "multiple_daily | daily | weekly | monthly | quarterly | ad_hoc",
  "estimated_time_minutes": <number — minutes per occurrence>,
  "tools_involved": ["Tool A", "Tool B"],
  "people_involved": ["Person Name"],
  "manual_steps": ["Step 1", "Step 2", ...],
  "pain_points": ["Specific pain quoted or inferred"],
  "data_sources": ["Where data comes from"],
  "data_destinations": ["Where data ends up"],
  "mentioned_by": ["Names of interviewees who described this"],
  "automation_recommendation": "Concrete tooling proposal in 1-2 sentences.",
  "scoring_factors": {
    "repetitiveness": 0-10,
    "data_structure": 0-10,
    "rule_based": 0-10,
    "tool_apis": 0-10,
    "time_impact": 0-10,
    "error_rate": 0-10
  },
  "confidence_score": 0.0-1.0
}

Rules:
- Identify between 6 and ${MAX_WORKFLOWS} workflows. Prefer fewer, sharper ones over many vague ones.
- Each workflow should be concretely actionable: "Wholesale Order Entry" not "Operations Work".
- Merge variants that are clearly the same workflow described by different people.
- Use the interviewees' real names in mentioned_by and people_involved.
- Output JSON only — no prose, no markdown fences.`;

  const userMessage = `<interviews>\n${transcript}\n</interviews>\n\nReturn the JSON now.`;

  let drafts: WorkflowDraft[];
  try {
    const result = await claudeJSON<{ workflows: WorkflowDraft[] }>({
      system,
      messages: [{ role: 'user', content: userMessage }],
      // 4096 truncated mid-array on rich 2-interview transcripts
      // (Mia + Jacob produced ~10 detailed workflows). 8192 gives Opus enough
      // room to enumerate the full set without cutting off.
      max_tokens: 8192,
      temperature: 0.2,
      model: CLAUDE_MODEL,
    });
    drafts = Array.isArray(result.workflows) ? result.workflows : [];
  } catch (err) {
    console.error('[workflow-mapper] Claude extraction failed:', err);
    return isDemoAudit
      ? demoWorkflows.map((w) => ({ ...w, audit_id: audit.id }))
      : [];
  }

  if (drafts.length === 0) {
    return isDemoAudit
      ? demoWorkflows.map((w) => ({ ...w, audit_id: audit.id }))
      : [];
  }

  // Cap to MAX_WORKFLOWS, prefer the higher-confidence ones.
  drafts = drafts
    .slice()
    .sort((a, b) => (b.confidence_score ?? 0.8) - (a.confidence_score ?? 0.8))
    .slice(0, MAX_WORKFLOWS);

  const now = new Date().toISOString();

  return drafts.map((draft) => buildWorkflowFromDraft(draft, audit.id, now));
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function buildTranscriptCorpus(
  members: TeamMember[],
  messagesByMember: Record<string, InterviewMessage[]>
): string {
  const sections: string[] = [];
  for (const member of members) {
    const messages = messagesByMember[member.id] ?? [];
    if (messages.length === 0) continue;
    const lines = messages.map((m) => {
      const speaker = m.role === 'user' ? member.name : 'Interviewer';
      return `${speaker}: ${m.content}`;
    });
    sections.push(
      `### ${member.name} — ${member.role}${member.department ? ` (${member.department})` : ''}\n${lines.join('\n')}`
    );
  }
  return sections.join('\n\n');
}

function buildWorkflowFromDraft(
  draft: WorkflowDraft,
  auditId: string,
  createdAt: string
): Workflow {
  const safeFrequency: WorkflowFrequency = isWorkflowFrequency(draft.frequency)
    ? draft.frequency
    : 'weekly';

  const partialFactors = draft.scoring_factors ?? {};
  const heuristic = inferScoringFactors({
    frequency: safeFrequency,
    estimated_time_minutes: clampPositive(draft.estimated_time_minutes, 1),
    tools_involved: draft.tools_involved ?? [],
    manual_steps: draft.manual_steps ?? [],
    pain_points: draft.pain_points ?? [],
    data_sources: draft.data_sources ?? [],
  });

  const factors: ScoringFactors = {
    repetitiveness: clampScore(partialFactors.repetitiveness ?? heuristic.repetitiveness),
    data_structure: clampScore(partialFactors.data_structure ?? heuristic.data_structure),
    rule_based: clampScore(partialFactors.rule_based ?? heuristic.rule_based),
    tool_apis: clampScore(partialFactors.tool_apis ?? heuristic.tool_apis),
    time_impact: clampScore(partialFactors.time_impact ?? heuristic.time_impact),
    error_rate: clampScore(partialFactors.error_rate ?? heuristic.error_rate),
  };

  const automation_score = scoreWorkflow(factors);
  const automation_feasibility: AutomationFeasibility = feasibilityFromScore(automation_score);

  const roi = estimateROI({
    department: draft.department ?? null,
    frequency: safeFrequency,
    estimated_time_minutes: clampPositive(draft.estimated_time_minutes, 1),
    automation_feasibility,
  });

  const hourly = inferHourlyRate(draft.department ?? null);
  const annualCost = Math.round(roi.weekly_hours_saved * WORKING_WEEKS_PER_YEAR * hourly);

  return {
    id: uuidv4(),
    audit_id: auditId,
    name: draft.name?.trim() || 'Unnamed Workflow',
    description: draft.description?.trim() || '',
    department: draft.department ?? null,
    frequency: safeFrequency,
    estimated_time_minutes: clampPositive(draft.estimated_time_minutes, 1),
    tools_involved: dedupe(draft.tools_involved ?? []),
    people_involved: dedupe(draft.people_involved ?? []),
    manual_steps: (draft.manual_steps ?? []).slice(0, 12),
    pain_points: (draft.pain_points ?? []).slice(0, 10),
    data_sources: dedupe(draft.data_sources ?? []),
    data_destinations: dedupe(draft.data_destinations ?? []),
    automation_score,
    automation_feasibility,
    estimated_weekly_hours: roi.weekly_hours_saved,
    estimated_annual_cost: annualCost,
    estimated_annual_savings: roi.annual_cost_saved,
    estimated_implementation_cost: roi.implementation_cost,
    automation_recommendation: draft.automation_recommendation?.trim() || '',
    mentioned_by: dedupe(draft.mentioned_by ?? []),
    confidence_score: typeof draft.confidence_score === 'number' ? clamp01(draft.confidence_score) : 0.85,
    created_at: createdAt,
  };
}

function isWorkflowFrequency(value: unknown): value is WorkflowFrequency {
  return (
    value === 'multiple_daily' ||
    value === 'daily' ||
    value === 'weekly' ||
    value === 'monthly' ||
    value === 'quarterly' ||
    value === 'ad_hoc'
  );
}

function clampScore(n: number): number {
  if (Number.isNaN(n) || typeof n !== 'number') return 5;
  return Math.max(0, Math.min(10, n));
}

function clamp01(n: number): number {
  if (Number.isNaN(n) || typeof n !== 'number') return 0.8;
  return Math.max(0, Math.min(1, n));
}

function clampPositive(n: number | undefined, min: number): number {
  if (typeof n !== 'number' || Number.isNaN(n) || n < min) return min;
  return n;
}

function dedupe(values: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const v of values) {
    const trimmed = (v ?? '').trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
  }
  return result;
}
