/**
 * AuditFlow scoring math.
 *
 * Pure functions only. Given a set of behavioural factors about a workflow,
 * compute its automation score, feasibility tier, and ROI projections.
 *
 * Weights and rates are calibrated against typical Australian SMB ops teams.
 */

import type { AutomationFeasibility, Workflow, WorkflowFrequency } from '@/types';
import { frequencyToWeekly } from './utils';

// ---------------------------------------------------------------------------
// Scoring factors
// ---------------------------------------------------------------------------

export interface ScoringFactors {
  /** How often the same steps repeat (0-10). 10 = identical every time. */
  repetitiveness: number;
  /** How structured the inputs/outputs are (0-10). 10 = JSON/CSV. */
  data_structure: number;
  /** How rule-based the decisions are (0-10). 10 = deterministic logic. */
  rule_based: number;
  /** Whether tools involved expose APIs (0-10). 10 = first-class APIs. */
  tool_apis: number;
  /** Total time consumed weekly (0-10). 10 = many hours each week. */
  time_impact: number;
  /** Frequency of human errors (0-10). 10 = errors every cycle. */
  error_rate: number;
}

/**
 * Weighted automation score (0-10, one decimal).
 * Weights: 25 / 20 / 20 / 15 / 10 / 10
 */
export function scoreWorkflow(factors: ScoringFactors): number {
  const weighted =
    factors.repetitiveness * 0.25 +
    factors.data_structure * 0.2 +
    factors.rule_based * 0.2 +
    factors.tool_apis * 0.15 +
    factors.time_impact * 0.1 +
    factors.error_rate * 0.1;

  // Round to one decimal
  return Math.round(weighted * 10) / 10;
}

export function feasibilityFromScore(score: number): AutomationFeasibility {
  if (score >= 7) return 'easy';
  if (score >= 4) return 'moderate';
  return 'complex';
}

// ---------------------------------------------------------------------------
// Hourly rate inference
// ---------------------------------------------------------------------------

/**
 * Industry-benchmarked hourly cost (AUD, fully loaded) keyed off department.
 * - Operations / admin / customer service: $60/hr
 * - Finance / specialist / engineering: $90/hr
 */
export function inferHourlyRate(department: string | null): number {
  if (!department) return 60;
  const d = department.toLowerCase();
  if (
    d.includes('finance') ||
    d.includes('account') ||
    d.includes('legal') ||
    d.includes('engineer') ||
    d.includes('product') ||
    d.includes('specialist') ||
    d.includes('data') ||
    d.includes('analyst')
  ) {
    return 90;
  }
  return 60;
}

// ---------------------------------------------------------------------------
// ROI projection
// ---------------------------------------------------------------------------

const WORKING_WEEKS_PER_YEAR = 48;

const IMPLEMENTATION_COST_BY_FEASIBILITY: Record<AutomationFeasibility, number> = {
  easy: 5000,
  moderate: 11000,
  complex: 20000,
};

export interface ROIEstimate {
  weekly_hours_saved: number;
  annual_hours_saved: number;
  annual_cost_saved: number;
  implementation_cost: number;
  roi_percentage: number;
  payback_months: number;
}

export interface WorkflowForROI {
  department: string | null;
  frequency: WorkflowFrequency;
  estimated_time_minutes: number;
  automation_feasibility: AutomationFeasibility;
}

/**
 * Project the dollars/hours/payback for a workflow.
 * Uses 48 working weeks per year. Implementation cost is keyed off feasibility.
 */
export function estimateROI(workflow: WorkflowForROI): ROIEstimate {
  const occurrencesPerWeek = frequencyToWeekly(workflow.frequency);
  const minutesPerWeek = occurrencesPerWeek * workflow.estimated_time_minutes;
  const weekly_hours_saved = Math.round((minutesPerWeek / 60) * 10) / 10;

  const hourly = inferHourlyRate(workflow.department);
  const annual_hours_saved = Math.round(weekly_hours_saved * WORKING_WEEKS_PER_YEAR);
  const annual_cost_saved = Math.round(annual_hours_saved * hourly);

  const implementation_cost =
    IMPLEMENTATION_COST_BY_FEASIBILITY[workflow.automation_feasibility] ??
    IMPLEMENTATION_COST_BY_FEASIBILITY.moderate;

  const roi_percentage =
    implementation_cost > 0
      ? Math.round(((annual_cost_saved - implementation_cost) / implementation_cost) * 100)
      : 0;

  const payback_months =
    annual_cost_saved > 0
      ? Math.round((implementation_cost / annual_cost_saved) * 12 * 10) / 10
      : 999;

  return {
    weekly_hours_saved,
    annual_hours_saved,
    annual_cost_saved,
    implementation_cost,
    roi_percentage,
    payback_months,
  };
}

// ---------------------------------------------------------------------------
// Heuristic factor inference (used when Claude returns partial data)
// ---------------------------------------------------------------------------

export interface FactorHeuristicInput {
  frequency: WorkflowFrequency;
  estimated_time_minutes: number;
  tools_involved: string[];
  manual_steps: string[];
  pain_points: string[];
  data_sources: string[];
}

const STRUCTURED_TOOL_KEYWORDS = [
  'shopify',
  'xero',
  'stripe',
  'hubspot',
  'salesforce',
  'quickbooks',
  'recharge',
  'klaviyo',
  'mailchimp',
  'gmail api',
  'slack',
  'notion',
  'asana',
  'trello',
];

const API_FRIENDLY_TOOLS = [
  'shopify',
  'xero',
  'stripe',
  'hubspot',
  'salesforce',
  'recharge',
  'klaviyo',
  'gmail',
  'slack',
  'notion',
  'asana',
  'auspost',
  'sendgrid',
  'twilio',
  'zendesk',
  'mailchimp',
];

/**
 * Build a reasonable ScoringFactors object from coarse workflow attributes.
 * Used as a fallback when an LLM returns workflows without explicit factor scores,
 * and as a sanity-clamp when it does.
 */
export function inferScoringFactors(input: FactorHeuristicInput): ScoringFactors {
  const tools = input.tools_involved.join(' ').toLowerCase();
  const sources = input.data_sources.join(' ').toLowerCase();
  const allText = [...input.manual_steps, ...input.pain_points].join(' ').toLowerCase();

  const repetitiveness =
    input.frequency === 'multiple_daily'
      ? 9.5
      : input.frequency === 'daily'
        ? 8.5
        : input.frequency === 'weekly'
          ? 7
          : input.frequency === 'monthly'
            ? 5.5
            : input.frequency === 'quarterly'
              ? 3.5
              : 4;

  // structured if dealing with system fields, csv exports, etc.
  let data_structure = 5;
  if (STRUCTURED_TOOL_KEYWORDS.some((k) => tools.includes(k) || sources.includes(k))) {
    data_structure += 3;
  }
  if (allText.includes('csv') || allText.includes('json')) data_structure += 1;
  if (allText.includes('pdf') || allText.includes('photo') || allText.includes('handwritten')) {
    data_structure -= 2.5;
  }
  data_structure = clamp(data_structure, 0, 10);

  // rule-based: short, deterministic step lists score high
  let rule_based = 6;
  if (input.manual_steps.length >= 4) rule_based += 1.5;
  if (allText.includes('judgement') || allText.includes('decide') || allText.includes('depends')) {
    rule_based -= 2;
  }
  if (allText.includes('template') || allText.includes('formula')) rule_based += 1;
  rule_based = clamp(rule_based, 0, 10);

  // API availability
  const apiHits = API_FRIENDLY_TOOLS.filter((t) => tools.includes(t)).length;
  let tool_apis = 4 + apiHits * 1.6;
  if (tools.includes('whatsapp') || tools.includes('phone')) tool_apis -= 2;
  tool_apis = clamp(tool_apis, 0, 10);

  // time impact: scale by weekly minutes
  const weeklyMinutes = frequencyToWeekly(input.frequency) * input.estimated_time_minutes;
  const time_impact = clamp(Math.log10(Math.max(1, weeklyMinutes)) * 3.2, 1, 10);

  // error rate from pain points
  let error_rate = 5;
  const errorWords = ['error', 'mistake', 'wrong', 'mismatch', 'oversold', 'duplicate', 'miss'];
  for (const w of errorWords) if (allText.includes(w)) error_rate += 0.7;
  error_rate = clamp(error_rate, 0, 10);

  return {
    repetitiveness: round1(repetitiveness),
    data_structure: round1(data_structure),
    rule_based: round1(rule_based),
    tool_apis: round1(tool_apis),
    time_impact: round1(time_impact),
    error_rate: round1(error_rate),
  };
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, n));
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

// ---------------------------------------------------------------------------
// Convenience: derive financials for a partially-built workflow record
// ---------------------------------------------------------------------------

export function applyFinancialsToWorkflow<
  W extends WorkflowForROI & {
    estimated_weekly_hours?: number;
    estimated_annual_cost?: number;
    estimated_annual_savings?: number;
    estimated_implementation_cost?: number;
  }
>(workflow: W): W & Pick<Workflow, 'estimated_weekly_hours' | 'estimated_annual_cost' | 'estimated_annual_savings' | 'estimated_implementation_cost'> {
  const roi = estimateROI(workflow);
  const hourly = inferHourlyRate(workflow.department);
  return {
    ...workflow,
    estimated_weekly_hours: roi.weekly_hours_saved,
    estimated_annual_cost: Math.round(roi.weekly_hours_saved * WORKING_WEEKS_PER_YEAR * hourly),
    estimated_annual_savings: roi.annual_cost_saved,
    estimated_implementation_cost: roi.implementation_cost,
  };
}
