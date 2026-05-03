/**
 * GET /api/audit/:auditId/build-this/:workflowId
 *
 * Generates an "if you were to build this automation, here's what it would
 * look like" implementation plan for a single workflow inside an audit.
 *
 * Powered by Claude Opus 4.7 — falls back to a deterministic synthesis of
 * the workflow's structured fields when the API key is missing.
 *
 * Results are cached in process for ~24h, keyed on (auditId, workflowId), to
 * avoid re-billing the API on repeated views of the same workflow.
 */

import { NextRequest, NextResponse } from 'next/server';
import { CLAUDE_MODEL, claudeJSON, isClaudeConfigured } from '@/lib/claude';
import { rateLimit, rateLimitHeaders } from '@/lib/rate-limit';
import { getAudit, getWorkflows } from '@/lib/store';
import type { BuildThisAutomationPlan, Workflow } from '@/types';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const RATE_LIMIT = { max: 6, windowMs: 60_000 };
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

interface CacheEntry {
  expiresAt: number;
  plan: BuildThisAutomationPlan;
}

const globalRef = globalThis as unknown as {
  __buildThisCache?: Map<string, CacheEntry>;
};

function getCache(): Map<string, CacheEntry> {
  if (!globalRef.__buildThisCache) {
    globalRef.__buildThisCache = new Map();
  }
  return globalRef.__buildThisCache;
}

const SYSTEM_PROMPT = `You are a senior automation engineer turning a manual business workflow into a concrete implementation plan a developer could start building today.

You will receive a workflow object describing how a real team currently does the work, including the tools they use, the manual steps, the pain points, and the data movement involved.

Your job is to design a pragmatic automation. Favour readily-available tools (HubSpot, Slack, Gmail, Google Sheets, Notion, Airtable, Stripe, Shopify, Xero, n8n, Zapier, Make, AWS Lambda, Supabase, Postgres, Twilio, custom Node services) over exotic ones. Be specific about which API endpoints / webhooks / scheduled jobs do which step.

Return ONLY a JSON object — no prose, no markdown — matching this exact shape:

{
  "title": "<short title for the automation>",
  "summary": "<one short paragraph in plain English explaining what this automation does end-to-end>",
  "architecture": [
    { "step": 1, "title": "<short step name>", "description": "<2-3 sentences on what happens at this step, including the trigger and the action>", "tools": ["..."] }
  ],
  "apis_required": ["<api or service> – <what it's used for>", ...],
  "data_flows": [
    { "from": "<system>", "to": "<system>", "trigger": "<what kicks this off>" }
  ],
  "estimated_dev_time_days": <whole number of dev-days for an experienced engineer>,
  "estimated_implementation_cost": <total AUD cost to ship — include dev time at ~$1500/day plus tooling>,
  "risks": ["<one short sentence per risk>"],
  "first_milestone": "<what to ship in week 1 to prove the value before building the rest>"
}

Rules:
- 4-7 architecture steps, in execution order, with step numbers starting at 1.
- Be concrete: use real tool names and real verbs ("POST to /v3/marketing/contacts", "trigger via Stripe webhook").
- estimated_dev_time_days must be a whole positive number; estimated_implementation_cost is in AUD.
- 2-4 risks. Keep each risk short.
- Output JSON only — no leading or trailing text, no code fences.`;

function buildUserPrompt(workflow: Workflow, companyName: string, industry: string | null): string {
  return [
    `Company: ${companyName}`,
    industry ? `Industry: ${industry}` : null,
    '',
    `Workflow name: ${workflow.name}`,
    `Department: ${workflow.department ?? 'unspecified'}`,
    `Frequency: ${workflow.frequency}`,
    `Estimated time per run: ${workflow.estimated_time_minutes} minutes`,
    `Estimated weekly hours spent: ${workflow.estimated_weekly_hours}`,
    `Automation feasibility: ${workflow.automation_feasibility}`,
    `Automation score (0-10): ${workflow.automation_score}`,
    '',
    `Description:`,
    workflow.description || '(no description)',
    '',
    `Tools currently involved: ${workflow.tools_involved.join(', ') || 'none mentioned'}`,
    `People involved: ${workflow.people_involved.join(', ') || 'unknown'}`,
    `Data sources: ${workflow.data_sources.join(', ') || 'unknown'}`,
    `Data destinations: ${workflow.data_destinations.join(', ') || 'unknown'}`,
    '',
    `Manual steps today:`,
    workflow.manual_steps.length
      ? workflow.manual_steps.map((s, i) => `  ${i + 1}. ${s}`).join('\n')
      : '  (none captured)',
    '',
    `Pain points reported:`,
    workflow.pain_points.length
      ? workflow.pain_points.map((p) => `  - ${p}`).join('\n')
      : '  (none captured)',
    '',
    `Existing automation recommendation (high level):`,
    workflow.automation_recommendation || '(none)',
    '',
    `Now design the automation. Return JSON only.`,
  ]
    .filter((line) => line !== null)
    .join('\n');
}

/**
 * Deterministic fallback when Claude isn't configured. Synthesises a credible
 * plan from the workflow's existing structured fields so the UI is always
 * useful in demo mode.
 */
function buildFallbackPlan(workflow: Workflow): BuildThisAutomationPlan {
  const tools = workflow.tools_involved.length ? workflow.tools_involved : ['HubSpot', 'Slack', 'Google Sheets'];
  const sources = workflow.data_sources.length ? workflow.data_sources : ['source system'];
  const destinations = workflow.data_destinations.length
    ? workflow.data_destinations
    : ['destination system'];

  const steps = (workflow.manual_steps.length ? workflow.manual_steps : [
    'Detect a new event in the source system',
    'Transform the payload into the target schema',
    'Write the record to the destination system',
    'Notify the team that the run completed',
  ]).slice(0, 6).map((s, i) => ({
    step: i + 1,
    title: s.length > 60 ? s.slice(0, 57) + '...' : s,
    description: `Automated equivalent of: "${s}". Triggered programmatically and logged for observability.`,
    tools: [tools[i % tools.length]].filter(Boolean) as string[],
  }));

  // Estimate dev days from workflow weekly hours (rough heuristic)
  const devDays = Math.max(
    3,
    Math.min(
      30,
      Math.ceil(workflow.estimated_weekly_hours * 0.6 + (workflow.automation_feasibility === 'complex' ? 8 : workflow.automation_feasibility === 'moderate' ? 4 : 2))
    )
  );

  return {
    title: `Automate: ${workflow.name}`,
    summary: `Replace the manual ${workflow.name.toLowerCase()} workflow with an event-driven automation that connects ${sources.join(', ')} to ${destinations.join(', ')}. The system listens for the trigger, applies the business rules currently performed by hand, and writes the result to the destination — eliminating ~${workflow.estimated_weekly_hours} hours of manual effort each week.`,
    architecture: steps,
    apis_required: tools.slice(0, 4).map((t) => `${t} API – orchestrate the relevant step in the pipeline`),
    data_flows: [
      {
        from: sources[0] ?? 'source',
        to: destinations[0] ?? 'destination',
        trigger: workflow.frequency.replace('_', ' '),
      },
    ],
    estimated_dev_time_days: devDays,
    estimated_implementation_cost: workflow.estimated_implementation_cost || devDays * 1500,
    risks: [
      'Initial integrations may surface edge cases not visible in the manual workflow',
      'Source-system API rate limits could cap throughput at scale',
      'Team adoption needs a clear rollout plan to avoid people falling back to the spreadsheet',
    ],
    first_milestone: `Ship a working pipeline for the single most common case (one source → one destination) by end of week 1, then iterate on the long tail.`,
  };
}

export async function GET(
  req: NextRequest,
  ctx: { params: Promise<{ auditId: string; workflowId: string }> }
) {
  const limit = rateLimit(req, 'build-this', RATE_LIMIT);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: 'Build-this requests are rate-limited; please wait.' },
      { status: 429, headers: rateLimitHeaders(limit, RATE_LIMIT.max) }
    );
  }

  const { auditId, workflowId } = await ctx.params;
  if (!UUID_RE.test(auditId) || !UUID_RE.test(workflowId)) {
    return NextResponse.json(
      { ok: false, error: 'Invalid auditId or workflowId' },
      { status: 400 }
    );
  }

  const url = new URL(req.url);
  const force = url.searchParams.get('force') === 'true';

  const cacheKey = `${auditId}:${workflowId}`;
  const cache = getCache();
  if (!force) {
    const hit = cache.get(cacheKey);
    if (hit && hit.expiresAt > Date.now()) {
      return NextResponse.json({ ok: true, plan: hit.plan, cached: true });
    }
  }

  const audit = await getAudit(auditId);
  if (!audit) {
    return NextResponse.json({ ok: false, error: 'Audit not found' }, { status: 404 });
  }

  const workflows = await getWorkflows(auditId);
  const workflow = workflows.find((w) => w.id === workflowId);
  if (!workflow) {
    return NextResponse.json({ ok: false, error: 'Workflow not found' }, { status: 404 });
  }

  let plan: BuildThisAutomationPlan;
  let usedFallback = false;

  if (!isClaudeConfigured) {
    plan = buildFallbackPlan(workflow);
    usedFallback = true;
  } else {
    try {
      const generated = await claudeJSON<BuildThisAutomationPlan>({
        model: CLAUDE_MODEL,
        max_tokens: 2048,
        temperature: 0.4,
        system: SYSTEM_PROMPT,
        messages: [
          {
            role: 'user',
            content: buildUserPrompt(workflow, audit.company_name, audit.industry),
          },
        ],
      });

      // Light shape validation; fall back if Claude returned something junky.
      if (
        !generated ||
        typeof generated !== 'object' ||
        !Array.isArray(generated.architecture) ||
        !Array.isArray(generated.risks)
      ) {
        plan = buildFallbackPlan(workflow);
        usedFallback = true;
      } else {
        plan = generated;
      }
    } catch (err) {
      console.error('[api/audit/:id/build-this/:workflowId] Claude failed:', err);
      plan = buildFallbackPlan(workflow);
      usedFallback = true;
    }
  }

  cache.set(cacheKey, { plan, expiresAt: Date.now() + CACHE_TTL_MS });

  return NextResponse.json({
    ok: true,
    plan,
    cached: false,
    fallback: usedFallback,
    workflow: { id: workflow.id, name: workflow.name },
  });
}
