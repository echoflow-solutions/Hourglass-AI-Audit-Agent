/**
 * Cross-interview pattern analyzer.
 *
 * Reads every interview plus the extracted workflows and surfaces the
 * cross-team patterns a McKinsey consultant would have spotted by tag-end of
 * week one: shared pain points, broken handoffs, duplicate work, tool gaps,
 * and communication bottlenecks.
 */

import { v4 as uuidv4 } from 'uuid';
import { claudeJSON, isClaudeConfigured, CLAUDE_MODEL } from './claude';
import { demoPatterns, DEMO_AUDIT_ID } from '@/data/demo-data';
import type {
  Audit,
  InterviewMessage,
  Pattern,
  PatternType,
  Severity,
  TeamMember,
  Workflow,
} from '@/types';

const VALID_PATTERN_TYPES: PatternType[] = [
  'shared_pain_point',
  'data_handoff',
  'duplicate_effort',
  'tool_gap',
  'communication_bottleneck',
];

const VALID_SEVERITIES: Severity[] = ['high', 'medium', 'low'];

interface PatternDraft {
  pattern_type: PatternType;
  title: string;
  description: string;
  mentioned_by: string[];
  severity: Severity;
  evidence: string;
  automation_opportunity: string;
  related_workflow_names?: string[];
}

interface AnalyzePatternsArgs {
  audit: Audit;
  members: TeamMember[];
  messagesByMember: Record<string, InterviewMessage[]>;
  workflows: Workflow[];
}

export async function analyzePatterns(args: AnalyzePatternsArgs): Promise<Pattern[]> {
  const { audit, members, messagesByMember, workflows } = args;

  // demoPatterns are tied to the seeded "Freshly Pressed" demo audit and
  // their IDs are not real UUIDs. Falling back to them on a non-demo audit
  // both pollutes the report with coffee-roastery content and trips the
  // Supabase UUID constraint when upsertPatterns tries to persist them.
  const isDemoAudit = audit.id === DEMO_AUDIT_ID;

  if (!isClaudeConfigured) {
    return isDemoAudit
      ? demoPatterns.map((p) => ({ ...p, audit_id: audit.id }))
      : [];
  }

  const transcript = buildTranscriptCorpus(members, messagesByMember);
  if (!transcript.trim()) {
    return isDemoAudit
      ? demoPatterns.map((p) => ({ ...p, audit_id: audit.id }))
      : [];
  }

  const workflowSummary = workflows
    .map(
      (w, i) =>
        `${i + 1}. "${w.name}" — ${w.department ?? 'unknown'}, ${w.estimated_weekly_hours}h/wk, mentioned by ${w.mentioned_by.join(', ') || 'unknown'}`
    )
    .join('\n');

  const system = `You are a senior process-improvement analyst studying ${audit.company_name}. You have already extracted a list of workflows. Your job now is to identify cross-cutting patterns — issues that show up across multiple interviews, multiple workflows, or multiple people.

There are 5 valid pattern types:
- "shared_pain_point": frustration mentioned by 2+ people about different workflows
- "data_handoff": data moves between people/systems and breaks something
- "duplicate_effort": multiple people doing the same/related work
- "tool_gap": missing tooling forcing manual workarounds
- "communication_bottleneck": cross-team work routed through ad-hoc messages or single people

Output strict JSON with one field "patterns" containing 4-7 high-quality pattern objects. Schema:
{
  "pattern_type": "...",
  "title": "Pithy 6-10 word title",
  "description": "2-3 sentence factual description grounded in interview content",
  "mentioned_by": ["Real interviewee names"],
  "severity": "high | medium | low",
  "evidence": "Direct quote(s) from the transcripts that justify this pattern",
  "automation_opportunity": "Concrete automation that would resolve it",
  "related_workflow_names": ["Names that match the workflow list provided"]
}

Rules:
- Patterns must be cross-cutting. If only one person mentioned it, it is a workflow not a pattern.
- Use exact interviewee names from the transcripts.
- Severity high = active money-losing or risk-creating issue. Medium = friction. Low = minor.
- Use up to 5 patterns of type "high" severity if the data supports it.
- Output JSON only — no markdown fences, no commentary.`;

  const userMessage = `<workflows>\n${workflowSummary}\n</workflows>\n\n<interviews>\n${transcript}\n</interviews>\n\nReturn the JSON now.`;

  let drafts: PatternDraft[];
  try {
    const result = await claudeJSON<{ patterns: PatternDraft[] }>({
      system,
      messages: [{ role: 'user', content: userMessage }],
      // 3000 was tight when 2+ interviews produce many cross-team patterns;
      // 6000 leaves Opus room to enumerate every pattern without truncation.
      max_tokens: 6000,
      temperature: 0.25,
      model: CLAUDE_MODEL,
    });
    drafts = Array.isArray(result.patterns) ? result.patterns : [];
  } catch (err) {
    console.error('[analyzer] Claude pattern analysis failed:', err);
    return isDemoAudit
      ? demoPatterns.map((p) => ({ ...p, audit_id: audit.id }))
      : [];
  }

  if (drafts.length === 0) {
    return isDemoAudit
      ? demoPatterns.map((p) => ({ ...p, audit_id: audit.id }))
      : [];
  }

  const now = new Date().toISOString();
  return drafts.map((draft) => buildPatternFromDraft(draft, audit.id, workflows, now));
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

function buildPatternFromDraft(
  draft: PatternDraft,
  auditId: string,
  workflows: Workflow[],
  createdAt: string
): Pattern {
  const pattern_type: PatternType = VALID_PATTERN_TYPES.includes(draft.pattern_type)
    ? draft.pattern_type
    : 'shared_pain_point';
  const severity: Severity = VALID_SEVERITIES.includes(draft.severity)
    ? draft.severity
    : 'medium';

  const related_workflow_ids = matchWorkflowIds(draft.related_workflow_names ?? [], workflows);

  return {
    id: uuidv4(),
    audit_id: auditId,
    pattern_type,
    title: draft.title?.trim() || 'Untitled pattern',
    description: draft.description?.trim() || '',
    mentioned_by: dedupe(draft.mentioned_by ?? []),
    severity,
    related_workflow_ids,
    evidence: draft.evidence?.trim() || '',
    automation_opportunity: draft.automation_opportunity?.trim() || '',
    created_at: createdAt,
  };
}

function matchWorkflowIds(names: string[], workflows: Workflow[]): string[] {
  const ids: string[] = [];
  for (const name of names) {
    const target = name.trim().toLowerCase();
    if (!target) continue;
    const direct = workflows.find((w) => w.name.toLowerCase() === target);
    if (direct) {
      ids.push(direct.id);
      continue;
    }
    // Loose match — any workflow whose name shares 3+ characters with the target token
    const fuzzy = workflows.find((w) => {
      const wn = w.name.toLowerCase();
      return wn.includes(target) || target.includes(wn);
    });
    if (fuzzy && !ids.includes(fuzzy.id)) ids.push(fuzzy.id);
  }
  return ids;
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
