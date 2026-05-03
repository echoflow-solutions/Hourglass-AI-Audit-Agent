/**
 * Convert an AuditReport + AuditWithMembers into a polished Markdown document
 * suitable for handing to a CEO. Renders cleanly in any markdown viewer
 * (GitHub, Notion, Obsidian, plain text editors).
 */

import { formatCurrency, formatHours, frequencyLabel } from './utils';
import type { AuditReport, AuditWithMembers, TeamMember, Workflow } from '@/types';

const TEAM_SIZE_LABELS: Record<string, string> = {
  '1-5': '1-5 people',
  '6-20': '6-20 people',
  '21-50': '21-50 people',
  '50+': '50+ people',
};

const FEASIBILITY_LABELS: Record<string, string> = {
  easy: 'Easy',
  moderate: 'Moderate',
  complex: 'Complex',
};

const SEVERITY_LABELS: Record<string, string> = {
  high: 'High',
  medium: 'Medium',
  low: 'Low',
};

const PATTERN_TYPE_LABELS: Record<string, string> = {
  shared_pain_point: 'Shared pain point',
  data_handoff: 'Data handoff',
  duplicate_effort: 'Duplicate effort',
  tool_gap: 'Tool gap',
  communication_bottleneck: 'Communication bottleneck',
};

export function exportReportToMarkdown(
  audit: AuditWithMembers,
  report: AuditReport
): string {
  const lines: string[] = [];
  const reportDate = new Date(report.created_at).toLocaleDateString('en-AU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const teamSize = audit.team_size
    ? TEAM_SIZE_LABELS[audit.team_size] ?? audit.team_size
    : 'small';

  // ---------------------------------------------------------------
  // Header
  // ---------------------------------------------------------------
  lines.push(`# AI Efficiency Audit Report`);
  lines.push('');
  lines.push(`## ${audit.company_name}`);
  lines.push('');
  if (audit.company_description) {
    lines.push(`> ${audit.company_description}`);
    lines.push('');
  }
  const metaBits = [audit.industry, `${teamSize} team`].filter(Boolean);
  lines.push(`**${metaBits.join(' · ')}**`);
  lines.push('');
  lines.push(`Prepared by AuditFlow · Autonomous AI Audit Agent · ${reportDate}`);
  lines.push('');
  lines.push('---');
  lines.push('');

  // ---------------------------------------------------------------
  // Headline numbers
  // ---------------------------------------------------------------
  lines.push('## Headline numbers');
  lines.push('');
  lines.push(`| Metric | Value |`);
  lines.push(`| --- | ---: |`);
  lines.push(
    `| Weekly hours identified for automation | **${formatHours(report.total_estimated_weekly_hours)}** |`
  );
  lines.push(
    `| Estimated annual savings | **${formatCurrency(report.total_estimated_annual_savings)}** |`
  );
  lines.push(`| Automatable workflows identified | **${report.total_workflows_identified}** |`);
  lines.push(`| Cross-team patterns detected | **${report.total_patterns_detected}** |`);
  lines.push('');
  lines.push('---');
  lines.push('');

  // ---------------------------------------------------------------
  // Executive summary
  // ---------------------------------------------------------------
  lines.push('## Executive Summary');
  lines.push('');
  // The summary may have multiple paragraphs separated by blank lines
  for (const paragraph of report.executive_summary.split(/\n\s*\n/)) {
    lines.push(paragraph.trim());
    lines.push('');
  }
  lines.push('---');
  lines.push('');

  // ---------------------------------------------------------------
  // Team interviews
  // ---------------------------------------------------------------
  lines.push('## Team Interviews');
  lines.push('');
  const completed = audit.team_members.filter(
    (m) => m.interview_status === 'completed'
  );
  const inProgress = audit.team_members.filter(
    (m) => m.interview_status === 'in_progress'
  );
  lines.push(
    `${audit.team_members.length} ${audit.team_members.length === 1 ? 'team member' : 'team members'} interviewed. ${completed.length} complete, ${inProgress.length} in progress.`
  );
  lines.push('');

  for (const member of audit.team_members) {
    lines.push(`### ${member.name}`);
    lines.push('');
    const roleParts = [member.role, member.department].filter(Boolean);
    lines.push(`*${roleParts.join(' · ')}*`);
    lines.push('');
    lines.push(`Status: **${prettyStatus(member.interview_status)}** · Messages: ${member.message_count} · Workflows attributed: ${member.workflows_identified}`);
    lines.push('');
    if (member.primary_pain_point) {
      lines.push(`> "${member.primary_pain_point}"`);
      lines.push('');
    }
  }

  lines.push('---');
  lines.push('');

  // ---------------------------------------------------------------
  // Top recommendations
  // ---------------------------------------------------------------
  if (report.top_recommendations.length > 0) {
    lines.push('## Top Recommendations');
    lines.push('');
    lines.push(
      'The highest-impact automations sorted by combination of effort and reward.'
    );
    lines.push('');

    report.top_recommendations.forEach((rec, idx) => {
      lines.push(`### ${idx + 1}. ${rec.title}`);
      lines.push('');
      lines.push(rec.description);
      lines.push('');
      lines.push(`**Current process.** ${rec.current_process}`);
      lines.push('');
      lines.push(`**Proposed automation.** ${rec.proposed_automation}`);
      lines.push('');
      lines.push(
        `- Saves **${formatHours(rec.weekly_hours_saved)} per week** (${formatCurrency(rec.annual_savings)} per year)`
      );
      lines.push(`- Implementation difficulty: **${FEASIBILITY_LABELS[rec.implementation_difficulty] ?? rec.implementation_difficulty}**`);
      lines.push(`- First-year ROI: **${Math.round(rec.roi_percentage)}%**`);
      lines.push('');
    });

    lines.push('---');
    lines.push('');
  }

  // ---------------------------------------------------------------
  // Workflow inventory
  // ---------------------------------------------------------------
  if (audit.workflows.length > 0) {
    lines.push('## Workflow Inventory');
    lines.push('');
    lines.push(
      `${audit.workflows.length} ${audit.workflows.length === 1 ? 'workflow' : 'workflows'} extracted. Sorted by automation score.`
    );
    lines.push('');

    const sorted = [...audit.workflows].sort(
      (a, b) => b.automation_score - a.automation_score
    );

    lines.push('| # | Workflow | Dept | Frequency | Hrs/wk | Score | Feasibility | Annual Savings |');
    lines.push('| ---: | --- | --- | --- | ---: | ---: | --- | ---: |');
    sorted.forEach((w, idx) => {
      lines.push(
        `| ${idx + 1} | ${escapeMd(w.name)} | ${w.department ?? '—'} | ${frequencyLabel(w.frequency)} | ${formatNumberSmart(w.estimated_weekly_hours)} | ${w.automation_score.toFixed(1)} | ${FEASIBILITY_LABELS[w.automation_feasibility] ?? w.automation_feasibility} | ${formatCurrency(w.estimated_annual_savings)} |`
      );
    });
    lines.push('');

    // Detailed entries
    lines.push('### Workflow Detail');
    lines.push('');
    sorted.forEach((w, idx) => {
      lines.push(`**${idx + 1}. ${w.name}**`);
      lines.push('');
      if (w.description) {
        lines.push(w.description);
        lines.push('');
      }
      const detailRows: string[] = [];
      detailRows.push(`- Department: ${w.department ?? '—'}`);
      detailRows.push(`- Frequency: ${frequencyLabel(w.frequency)}`);
      detailRows.push(`- Time per occurrence: ${w.estimated_time_minutes} min`);
      detailRows.push(`- Estimated weekly hours: ${formatNumberSmart(w.estimated_weekly_hours)}`);
      detailRows.push(`- Annual savings if automated: ${formatCurrency(w.estimated_annual_savings)}`);
      detailRows.push(`- Implementation cost (est.): ${formatCurrency(w.estimated_implementation_cost)}`);
      detailRows.push(`- Automation score: ${w.automation_score.toFixed(1)} / 10 (${FEASIBILITY_LABELS[w.automation_feasibility] ?? w.automation_feasibility})`);
      if (w.tools_involved.length) {
        detailRows.push(`- Tools involved: ${w.tools_involved.join(', ')}`);
      }
      if (w.people_involved.length) {
        detailRows.push(`- People involved: ${w.people_involved.join(', ')}`);
      }
      if (w.mentioned_by.length) {
        detailRows.push(`- Mentioned by: ${w.mentioned_by.join(', ')}`);
      }
      lines.push(...detailRows);
      lines.push('');

      if (w.pain_points.length) {
        lines.push('Pain points:');
        for (const p of w.pain_points) {
          lines.push(`- ${p}`);
        }
        lines.push('');
      }

      if (w.manual_steps.length) {
        lines.push('Current manual steps:');
        w.manual_steps.forEach((step, i) => {
          lines.push(`${i + 1}. ${step}`);
        });
        lines.push('');
      }

      if (w.automation_recommendation) {
        lines.push(`> **Recommendation:** ${w.automation_recommendation}`);
        lines.push('');
      }
    });

    lines.push('---');
    lines.push('');
  }

  // ---------------------------------------------------------------
  // Cross-team patterns
  // ---------------------------------------------------------------
  if (audit.patterns.length > 0) {
    lines.push('## Cross-team Patterns');
    lines.push('');
    lines.push(
      `${audit.patterns.length} ${audit.patterns.length === 1 ? 'pattern' : 'patterns'} surfaced from comparing interviews across the team.`
    );
    lines.push('');

    const orderedPatterns = [...audit.patterns].sort((a, b) => {
      const sev = (s: string) => (s === 'high' ? 0 : s === 'medium' ? 1 : 2);
      return sev(a.severity) - sev(b.severity);
    });

    for (const pattern of orderedPatterns) {
      lines.push(`### ${pattern.title}`);
      lines.push('');
      lines.push(
        `**Type:** ${PATTERN_TYPE_LABELS[pattern.pattern_type] ?? pattern.pattern_type} · **Severity:** ${SEVERITY_LABELS[pattern.severity] ?? pattern.severity}`
      );
      lines.push('');
      if (pattern.mentioned_by.length) {
        lines.push(`*Mentioned by: ${pattern.mentioned_by.join(', ')}*`);
        lines.push('');
      }
      lines.push(pattern.description);
      lines.push('');
      if (pattern.evidence) {
        lines.push(`> ${pattern.evidence}`);
        lines.push('');
      }
      if (pattern.automation_opportunity) {
        lines.push(`**Automation opportunity.** ${pattern.automation_opportunity}`);
        lines.push('');
      }
    }

    lines.push('---');
    lines.push('');
  }

  // ---------------------------------------------------------------
  // Implementation roadmap
  // ---------------------------------------------------------------
  if (report.implementation_roadmap.length > 0) {
    lines.push('## Implementation Roadmap');
    lines.push('');
    lines.push(
      'Three phases sequenced by ROI. Quick wins first, then moderate efforts, then complex transformations.'
    );
    lines.push('');

    const workflowById = new Map(
      audit.workflows.map((w) => [w.id, w])
    );

    for (const phase of report.implementation_roadmap) {
      lines.push(`### Phase ${phase.phase} · ${phase.title}`);
      lines.push('');
      lines.push(`*Timeline: ${phase.timeline}*`);
      lines.push('');
      lines.push(phase.description);
      lines.push('');

      if (phase.workflow_ids.length) {
        lines.push('**Workflows in this phase:**');
        for (const wid of phase.workflow_ids) {
          const w = workflowById.get(wid);
          if (w) {
            lines.push(`- ${w.name} (Score ${w.automation_score.toFixed(1)} · ${formatCurrency(w.estimated_annual_savings)}/yr)`);
          }
        }
        lines.push('');
      }

      lines.push(
        `**Phase totals:** ${formatHours(phase.estimated_hours_saved_weekly)} per week saved · ${formatCurrency(phase.estimated_annual_savings)} per year`
      );
      lines.push('');
    }

    lines.push('---');
    lines.push('');
  }

  // ---------------------------------------------------------------
  // Systemic themes
  // ---------------------------------------------------------------
  if (report.systemic_themes && report.systemic_themes.length > 0) {
    lines.push('## Systemic Themes');
    lines.push('');
    lines.push(
      'Patterns that span the whole organisation, beyond any single workflow or team.'
    );
    lines.push('');
    for (const theme of report.systemic_themes) {
      lines.push(`- ${theme}`);
    }
    lines.push('');
    lines.push('---');
    lines.push('');
  }

  // ---------------------------------------------------------------
  // Methodology
  // ---------------------------------------------------------------
  lines.push('## Methodology');
  lines.push('');
  lines.push(
    `This report was generated by AuditFlow, an autonomous AI audit agent. It conducted interviews with ${audit.team_members.length} ${audit.team_members.length === 1 ? 'team member' : 'team members'} via chat, processed the conversation transcripts, identified ${audit.workflows.length} ${audit.workflows.length === 1 ? 'workflow' : 'workflows'}, and detected ${audit.patterns.length} cross-team ${audit.patterns.length === 1 ? 'pattern' : 'patterns'}.`
  );
  lines.push('');
  lines.push('### Automation Scoring Rubric');
  lines.push('');
  lines.push('Each workflow is scored 0 to 10 against six weighted factors:');
  lines.push('');
  lines.push('| Factor | Weight | What it measures |');
  lines.push('| --- | ---: | --- |');
  lines.push('| Repetitiveness | 25% | How often the task repeats |');
  lines.push('| Data structure | 20% | Whether the data is structured (CSV, DB) or unstructured |');
  lines.push('| Rule-based logic | 20% | Whether decisions are deterministic vs judgement |');
  lines.push('| Tool API availability | 15% | Whether the systems involved expose APIs |');
  lines.push('| Time impact | 10% | Hours per week the workflow consumes |');
  lines.push('| Error rate | 10% | How often manual mistakes occur |');
  lines.push('');
  lines.push(
    '### Hourly rate benchmarks (AUD)'
  );
  lines.push('');
  lines.push('- Operations and admin roles: $60/hr');
  lines.push('- Finance and specialist roles: $90/hr');
  lines.push('');
  lines.push('---');
  lines.push('');
  lines.push(
    `*Generated by AuditFlow on ${reportDate}. AuditFlow is an autonomous AI audit agent built for the Hourglass AI Agent Challenge.*`
  );
  lines.push('');

  return lines.join('\n');
}

function prettyStatus(status: string): string {
  switch (status) {
    case 'completed':
      return 'Complete';
    case 'in_progress':
      return 'In progress';
    case 'pending':
      return 'Not started';
    default:
      return status;
  }
}

function escapeMd(s: string): string {
  return s.replace(/\|/g, '\\|');
}

function formatNumberSmart(n: number): string {
  if (Number.isInteger(n)) return String(n);
  return n.toFixed(1);
}

/**
 * Trigger a file download in the browser. Caller should be a 'use client'
 * component running in the browser.
 */
export function downloadFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
