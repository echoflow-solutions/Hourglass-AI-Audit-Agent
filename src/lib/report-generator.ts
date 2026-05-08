/**
 * Compile a final AuditReport from extracted workflows and patterns.
 *
 * The compiler is deterministic. It only delegates to Claude for narrative
 * prose (executive summary). Everything financial is computed from the
 * workflow data itself so totals are reproducible.
 */

import { v4 as uuidv4 } from 'uuid';
import { claudeComplete, isClaudeConfigured, CLAUDE_MODEL } from './claude';
import { demoReport } from '@/data/demo-data';
import { formatCurrency, formatHours } from './utils';
import type {
  Audit,
  AuditReport,
  AutomationFeasibility,
  Pattern,
  RoadmapPhase,
  TeamMember,
  TopRecommendation,
  Workflow,
} from '@/types';

interface GenerateReportArgs {
  audit: Audit;
  members: TeamMember[];
  workflows: Workflow[];
  patterns: Pattern[];
}

export async function generateReport(args: GenerateReportArgs): Promise<AuditReport> {
  const { audit, members, workflows, patterns } = args;

  // ---- Totals ----------------------------------------------------------------
  const total_estimated_weekly_hours = round1(
    workflows.reduce((sum, w) => sum + (w.estimated_weekly_hours ?? 0), 0)
  );
  const total_estimated_annual_savings = workflows.reduce(
    (sum, w) => sum + (w.estimated_annual_savings ?? 0),
    0
  );
  const total_workflows_identified = workflows.length;
  const total_patterns_detected = patterns.length;

  // ---- Top recommendations ---------------------------------------------------
  const top_recommendations: TopRecommendation[] = workflows
    .slice()
    .sort(
      (a, b) =>
        b.automation_score * b.estimated_annual_savings -
        a.automation_score * a.estimated_annual_savings
    )
    .slice(0, 5)
    .map((w) => buildTopRecommendation(w));

  // ---- Roadmap phases --------------------------------------------------------
  const implementation_roadmap = buildRoadmap(workflows);

  // ---- Systemic themes -------------------------------------------------------
  const systemic_themes = patterns.length
    ? patterns
        .slice()
        .sort((a, b) => severityRank(a.severity) - severityRank(b.severity))
        .slice(0, 5)
        .map((p) => p.title)
    : demoReport.systemic_themes;

  // ---- Executive summary -----------------------------------------------------
  let executive_summary = demoReport.executive_summary;
  if (isClaudeConfigured && workflows.length > 0) {
    try {
      executive_summary = await synthesiseExecutiveSummary({
        audit,
        members,
        workflows,
        patterns,
        total_estimated_weekly_hours,
        total_estimated_annual_savings,
        total_workflows_identified,
        total_patterns_detected,
        top_recommendations,
      });
    } catch (err) {
      console.error('[report-generator] Claude summary failed; falling back to demo summary:', err);
    }
  }

  const now = new Date().toISOString();

  const report: AuditReport = {
    id: uuidv4(),
    audit_id: audit.id,
    executive_summary,
    total_estimated_weekly_hours,
    total_estimated_annual_savings,
    total_workflows_identified,
    total_patterns_detected,
    top_recommendations,
    implementation_roadmap,
    systemic_themes,
    full_report_json: {
      generated_at: now,
      workflow_ids: workflows.map((w) => w.id),
      pattern_ids: patterns.map((p) => p.id),
    },
    created_at: now,
  };

  return report;
}

// ---------------------------------------------------------------------------
// Narrative
// ---------------------------------------------------------------------------

interface SummaryArgs extends GenerateReportArgs {
  total_estimated_weekly_hours: number;
  total_estimated_annual_savings: number;
  total_workflows_identified: number;
  total_patterns_detected: number;
  top_recommendations: TopRecommendation[];
}

async function synthesiseExecutiveSummary(args: SummaryArgs): Promise<string> {
  const {
    audit,
    members,
    patterns,
    workflows,
    total_estimated_weekly_hours,
    total_estimated_annual_savings,
    total_workflows_identified,
    total_patterns_detected,
    top_recommendations,
  } = args;

  const totalImplementation = workflows.reduce(
    (sum, w) => sum + (w.estimated_implementation_cost ?? 0),
    0
  );
  const netRoi =
    totalImplementation > 0
      ? Math.round(
          ((total_estimated_annual_savings - totalImplementation) / totalImplementation) * 100
        )
      : 0;

  const topPatterns = patterns
    .slice()
    .sort((a, b) => severityRank(a.severity) - severityRank(b.severity))
    .slice(0, 3);

  const topThree = top_recommendations.slice(0, 3);

  const system = `You are writing the executive summary for an AI process-audit report. The audience is a busy founder/CEO. The voice is plain, confident, McKinsey-grade — no fluff, no hype, no emojis, no em dashes inside sentences. You may use " — " as a decorative separator between metadata only. Every paragraph references specific findings.

Output exactly 4 paragraphs, separated by blank lines. No headings. No markdown. Each paragraph is 3-5 sentences.

Paragraph 1: Set the scene. Where is the team now, what did the audit reveal at a structural level, and what is the framing? Reference the company name and team size.
Paragraph 2: Quantify the opportunity using the totals provided. Mention specific weekly hours, dollar savings, and net ROI.
Paragraph 3: The single highest-impact intervention. Use the top recommendation: name the workflow, explain the current pain, sketch the automation, and call out the time saved.
Paragraph 4: The most important systemic risk or theme. Use the top pattern. End with a clear strategic call to action.`;

  const factsBlock = `Company: ${audit.company_name}
Industry: ${audit.industry ?? 'unspecified'}
Team size: ${audit.team_size ?? 'unspecified'} (${members.length} interviewed)
Total weekly hours that can be automated: ${total_estimated_weekly_hours}
Total annual savings: ${formatCurrency(total_estimated_annual_savings)}
Total estimated implementation cost: ${formatCurrency(totalImplementation)}
Net first-year ROI: ${netRoi}%
Workflows identified: ${total_workflows_identified}
Cross-team patterns detected: ${total_patterns_detected}

Top 3 recommendations:
${topThree
  .map(
    (r, i) =>
      `${i + 1}. "${r.title}" — ${formatHours(r.weekly_hours_saved)}/wk saved, ${formatCurrency(
        r.annual_savings
      )}/yr (${r.implementation_difficulty}). Current: ${r.current_process}`
  )
  .join('\n')}

Top 3 patterns:
${topPatterns.map((p) => `- ${p.severity.toUpperCase()}: ${p.title}. ${p.description}`).join('\n')}`;

  const text = await claudeComplete({
    model: CLAUDE_MODEL,
    system,
    messages: [{ role: 'user', content: factsBlock }],
    // 1200 truncated executive summaries on rich audits — bumped to 2400 so
    // the summary can run a few extra paragraphs without being clipped.
    max_tokens: 2400,
    temperature: 0.55,
  });

  return text.trim() || demoReport.executive_summary;
}

// ---------------------------------------------------------------------------
// Top recommendations
// ---------------------------------------------------------------------------

function buildTopRecommendation(w: Workflow): TopRecommendation {
  const hourly = inferHourlyFromCost(w);
  const minutesPerOccurrence = w.estimated_time_minutes;
  const stepCount = w.manual_steps.length;

  const current_process = w.manual_steps.length
    ? `${capitaliseFirst(w.people_involved[0] ?? 'The team')} currently runs ${stepCount} manual step${stepCount === 1 ? '' : 's'} per occurrence (~${minutesPerOccurrence} min each), totalling ${formatHours(w.estimated_weekly_hours)} per week. ${w.pain_points[0] ?? ''}`.trim()
    : `Existing process consumes ${formatHours(w.estimated_weekly_hours)} per week of manual time across ${w.tools_involved.length || 'multiple'} tools.`;

  const proposed_automation = w.automation_recommendation
    ? w.automation_recommendation
    : `Automate the handoff using direct integrations between ${w.tools_involved.slice(0, 3).join(', ') || 'the tools involved'}, with a thin LLM layer for the unstructured edge cases.`;

  const roi_percentage =
    w.estimated_implementation_cost > 0
      ? Math.round(
          ((w.estimated_annual_savings - w.estimated_implementation_cost) /
            w.estimated_implementation_cost) *
            100
        )
      : 0;

  return {
    workflow_id: w.id,
    title: w.name,
    description: w.description,
    current_process,
    proposed_automation,
    weekly_hours_saved: w.estimated_weekly_hours,
    annual_savings: w.estimated_annual_savings,
    implementation_difficulty: w.automation_feasibility,
    roi_percentage: hourly > 0 ? roi_percentage : roi_percentage,
  };
}

function inferHourlyFromCost(w: Workflow): number {
  if (w.estimated_weekly_hours <= 0) return 60;
  const annualHours = w.estimated_weekly_hours * 48;
  if (annualHours === 0) return 60;
  return Math.round(w.estimated_annual_cost / annualHours);
}

// ---------------------------------------------------------------------------
// Roadmap
// ---------------------------------------------------------------------------

function buildRoadmap(workflows: Workflow[]): RoadmapPhase[] {
  const tiers: Record<AutomationFeasibility, Workflow[]> = {
    easy: workflows.filter((w) => w.automation_feasibility === 'easy'),
    moderate: workflows.filter((w) => w.automation_feasibility === 'moderate'),
    complex: workflows.filter((w) => w.automation_feasibility === 'complex'),
  };

  return [
    {
      phase: 1,
      title: 'Quick Wins',
      timeline: 'Week 1-4',
      description:
        'High-ROI, low-complexity automations that recover the most operational hours fastest. Each can be live within 30 days using existing APIs.',
      workflow_ids: tiers.easy.map((w) => w.id),
      estimated_hours_saved_weekly: round1(sumHours(tiers.easy)),
      estimated_annual_savings: sumSavings(tiers.easy),
    },
    {
      phase: 2,
      title: 'Core Improvements',
      timeline: 'Month 2-3',
      description:
        'Moderate-complexity automations that address the highest-severity patterns: spreadsheet bridges and cross-team handoffs. Requires careful integration work but delivers compounding value.',
      workflow_ids: tiers.moderate.map((w) => w.id),
      estimated_hours_saved_weekly: round1(sumHours(tiers.moderate)),
      estimated_annual_savings: sumSavings(tiers.moderate),
    },
    {
      phase: 3,
      title: 'Strategic Transformation',
      timeline: 'Month 4-6',
      description:
        'Foundational changes that pay back over a longer horizon: end-to-end finance dashboards, customer-feedback intelligence layers, and consolidated operations data layers.',
      workflow_ids: tiers.complex.map((w) => w.id),
      estimated_hours_saved_weekly: round1(sumHours(tiers.complex)),
      estimated_annual_savings: sumSavings(tiers.complex),
    },
  ];
}

function sumHours(ws: Workflow[]): number {
  return ws.reduce((s, w) => s + (w.estimated_weekly_hours ?? 0), 0);
}

function sumSavings(ws: Workflow[]): number {
  return ws.reduce((s, w) => s + (w.estimated_annual_savings ?? 0), 0);
}

// ---------------------------------------------------------------------------
// Utilities
// ---------------------------------------------------------------------------

function severityRank(severity: string): number {
  if (severity === 'high') return 0;
  if (severity === 'medium') return 1;
  return 2;
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function capitaliseFirst(s: string): string {
  if (!s) return s;
  return s.charAt(0).toUpperCase() + s.slice(1);
}
