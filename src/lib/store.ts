/**
 * AuditFlow data layer.
 *
 * In production this proxies through Supabase. When Supabase isn't configured
 * (the public demo case) it falls back to an in-memory store that holds many
 * audits at once (demo + any live audits the user creates). The same surface
 * is used by API routes and server components so the rest of the app does
 * not care which backend is live.
 */

import { v4 as uuidv4 } from 'uuid';
import { getSupabaseAdmin, isSupabaseConfigured } from './supabase';
import {
  buildDemoStore,
  DEMO_AUDIT_ID,
} from '@/data/demo-data';
import type {
  Audit,
  AuditReport,
  AuditStatus,
  AuditWithMembers,
  InterviewMessage,
  InterviewStatus,
  MessageType,
  Pattern,
  TeamMember,
  TopicCategory,
  Workflow,
} from '@/types';

// ---------------------------------------------------------------------------
// In-memory multi-audit store (process-wide singleton)
// ---------------------------------------------------------------------------

interface AuditState {
  audit: Audit;
  team_members: TeamMember[];
  messages: Record<string, InterviewMessage[]>;
  workflows: Workflow[];
  patterns: Pattern[];
  report: AuditReport | null;
}

const globalRef = globalThis as unknown as {
  __auditStore?: Map<string, AuditState>;
};

function getStore(): Map<string, AuditState> {
  if (!globalRef.__auditStore) {
    globalRef.__auditStore = new Map();
    seedDemoIntoStore();
  }
  return globalRef.__auditStore;
}

function seedDemoIntoStore() {
  if (!globalRef.__auditStore) globalRef.__auditStore = new Map();
  const demo = buildDemoStore();
  globalRef.__auditStore.set(demo.audit.id, {
    audit: demo.audit,
    team_members: demo.team_members,
    messages: demo.messages,
    workflows: demo.workflows,
    patterns: demo.patterns,
    report: demo.report,
  });
}

/** Reset only the demo audit. Live audits created by the user are preserved. */
export function resetDemoStore(): void {
  if (!globalRef.__auditStore) globalRef.__auditStore = new Map();
  seedDemoIntoStore();
}

export function isDemoAudit(auditId: string): boolean {
  return auditId === DEMO_AUDIT_ID;
}

// ---------------------------------------------------------------------------
// Read operations
// ---------------------------------------------------------------------------

export async function getAudit(auditId: string): Promise<Audit | null> {
  if (isSupabaseConfigured) {
    const supa = getSupabaseAdmin();
    if (!supa) return null;
    const { data } = await supa.from('audits').select('*').eq('id', auditId).maybeSingle();
    return (data as Audit | null) ?? null;
  }

  const state = getStore().get(auditId);
  return state?.audit ?? null;
}

export async function getTeamMembers(auditId: string): Promise<TeamMember[]> {
  if (isSupabaseConfigured) {
    const supa = getSupabaseAdmin();
    if (!supa) return [];
    const { data } = await supa
      .from('team_members')
      .select('*')
      .eq('audit_id', auditId)
      .order('created_at');
    return (data as TeamMember[]) ?? [];
  }

  return getStore().get(auditId)?.team_members ?? [];
}

export async function getTeamMember(memberId: string): Promise<TeamMember | null> {
  if (isSupabaseConfigured) {
    const supa = getSupabaseAdmin();
    if (!supa) return null;
    const { data } = await supa.from('team_members').select('*').eq('id', memberId).maybeSingle();
    return (data as TeamMember | null) ?? null;
  }

  for (const state of getStore().values()) {
    const found = state.team_members.find((m) => m.id === memberId);
    if (found) return found;
  }
  return null;
}

export async function getMessages(memberId: string): Promise<InterviewMessage[]> {
  if (isSupabaseConfigured) {
    const supa = getSupabaseAdmin();
    if (!supa) return [];
    const { data } = await supa
      .from('interview_messages')
      .select('*')
      .eq('team_member_id', memberId)
      .order('created_at');
    return (data as InterviewMessage[]) ?? [];
  }

  for (const state of getStore().values()) {
    if (state.messages[memberId]) return state.messages[memberId];
  }
  return [];
}

export async function getWorkflows(auditId: string): Promise<Workflow[]> {
  if (isSupabaseConfigured) {
    const supa = getSupabaseAdmin();
    if (!supa) return [];
    const { data } = await supa
      .from('workflows')
      .select('*')
      .eq('audit_id', auditId)
      .order('automation_score', { ascending: false });
    return (data as Workflow[]) ?? [];
  }

  const state = getStore().get(auditId);
  if (!state) return [];
  return [...state.workflows].sort(
    (a, b) => b.automation_score - a.automation_score
  );
}

export async function getPatterns(auditId: string): Promise<Pattern[]> {
  if (isSupabaseConfigured) {
    const supa = getSupabaseAdmin();
    if (!supa) return [];
    const { data } = await supa
      .from('patterns')
      .select('*')
      .eq('audit_id', auditId);
    return (data as Pattern[]) ?? [];
  }

  return getStore().get(auditId)?.patterns ?? [];
}

export async function getReport(auditId: string): Promise<AuditReport | null> {
  if (isSupabaseConfigured) {
    const supa = getSupabaseAdmin();
    if (!supa) return null;
    const { data } = await supa
      .from('audit_reports')
      .select('*')
      .eq('audit_id', auditId)
      .maybeSingle();
    return (data as AuditReport | null) ?? null;
  }

  return getStore().get(auditId)?.report ?? null;
}

export async function listAudits(): Promise<Audit[]> {
  if (isSupabaseConfigured) {
    const supa = getSupabaseAdmin();
    if (!supa) return [];
    const { data } = await supa
      .from('audits')
      .select('*')
      .order('created_at', { ascending: false });
    return (data as Audit[]) ?? [];
  }

  const audits = Array.from(getStore().values()).map((s) => s.audit);
  // Newest first, with the demo always at the end (it predates everything else
  // visually but is the canonical example, so it sits last in the list)
  return audits.sort((a, b) => {
    if (a.id === DEMO_AUDIT_ID) return 1;
    if (b.id === DEMO_AUDIT_ID) return -1;
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });
}

export async function getAuditWithMembers(auditId: string): Promise<AuditWithMembers | null> {
  const audit = await getAudit(auditId);
  if (!audit) return null;

  const [team, workflows, patterns, report] = await Promise.all([
    getTeamMembers(auditId),
    getWorkflows(auditId),
    getPatterns(auditId),
    getReport(auditId),
  ]);

  // Hydrate per-member stats (message count + workflows attributed)
  const enrichedTeam = await Promise.all(
    team.map(async (member) => {
      const messages = await getMessages(member.id);
      const memberWorkflows = workflows.filter((w) => w.mentioned_by.includes(member.name));
      const primaryPainPoint = memberWorkflows
        .flatMap((w) => w.pain_points)
        .find(Boolean) ?? null;
      return {
        ...member,
        message_count: messages.length,
        workflows_identified: memberWorkflows.length,
        primary_pain_point: primaryPainPoint,
      };
    })
  );

  return {
    ...audit,
    team_members: enrichedTeam,
    workflows,
    patterns,
    report,
  };
}

// ---------------------------------------------------------------------------
// Write operations
// ---------------------------------------------------------------------------

export interface CreateAuditInput {
  company_name: string;
  company_description?: string;
  industry?: string;
  team_size?: string;
  team_members: Array<{
    name: string;
    role: string;
    department?: string;
    email?: string;
  }>;
}

export async function createAudit(input: CreateAuditInput): Promise<{
  audit: Audit;
  team_members: TeamMember[];
}> {
  const auditId = uuidv4();
  const now = new Date().toISOString();
  const audit: Audit = {
    id: auditId,
    company_name: input.company_name,
    company_description: input.company_description ?? null,
    industry: input.industry ?? null,
    team_size: (input.team_size as Audit['team_size']) ?? null,
    status: 'setup',
    share_token: uuidv4().replace(/-/g, '').slice(0, 24),
    created_at: now,
    updated_at: now,
    report_generated_at: null,
  };
  const team_members: TeamMember[] = input.team_members.map((m) => ({
    id: uuidv4(),
    audit_id: auditId,
    name: m.name,
    role: m.role,
    department: m.department ?? null,
    email: m.email ?? null,
    interview_status: 'pending',
    interview_started_at: null,
    interview_completed_at: null,
    invitation_token: uuidv4().replace(/-/g, '').slice(0, 24),
    created_at: now,
  }));

  if (isSupabaseConfigured) {
    const supa = getSupabaseAdmin();
    if (!supa) throw new Error('Supabase admin client unavailable');
    await supa.from('audits').insert(audit);
    await supa.from('team_members').insert(team_members);
  } else {
    // Add the new audit to the in-memory store WITHOUT touching the demo.
    getStore().set(auditId, {
      audit,
      team_members,
      messages: Object.fromEntries(team_members.map((m) => [m.id, []])),
      workflows: [],
      patterns: [],
      report: null,
    });
  }

  return { audit, team_members };
}

export async function updateAuditStatus(
  auditId: string,
  status: AuditStatus
): Promise<void> {
  if (isSupabaseConfigured) {
    const supa = getSupabaseAdmin();
    if (!supa) return;
    await supa.from('audits').update({ status, updated_at: new Date().toISOString() }).eq('id', auditId);
    return;
  }
  const state = getStore().get(auditId);
  if (state) {
    state.audit = { ...state.audit, status, updated_at: new Date().toISOString() };
  }
}

export interface UpdateAuditPatch {
  company_name?: string;
  company_description?: string | null;
  industry?: string | null;
  team_size?: Audit['team_size'];
}

/**
 * Patch user-editable audit fields. Returns the updated audit, or null if it
 * does not exist. Whitelists the fields that callers are allowed to change so
 * a misuse can't accidentally clobber tokens or status.
 */
export async function updateAudit(
  auditId: string,
  patch: UpdateAuditPatch
): Promise<Audit | null> {
  const updates: Record<string, unknown> = {};
  if (patch.company_name !== undefined) updates.company_name = patch.company_name;
  if (patch.company_description !== undefined)
    updates.company_description = patch.company_description;
  if (patch.industry !== undefined) updates.industry = patch.industry;
  if (patch.team_size !== undefined) updates.team_size = patch.team_size;
  if (Object.keys(updates).length === 0) {
    return getAudit(auditId);
  }
  updates.updated_at = new Date().toISOString();

  if (isSupabaseConfigured) {
    const supa = getSupabaseAdmin();
    if (!supa) return null;
    const { data } = await supa
      .from('audits')
      .update(updates)
      .eq('id', auditId)
      .select('*')
      .maybeSingle();
    return (data as Audit | null) ?? null;
  }

  const state = getStore().get(auditId);
  if (!state) return null;
  state.audit = { ...state.audit, ...updates } as Audit;
  return state.audit;
}

/**
 * Delete an audit and all dependent rows (cascade in Supabase). The caller
 * is expected to enforce business rules such as "do not delete the demo".
 */
export async function deleteAudit(auditId: string): Promise<boolean> {
  if (isSupabaseConfigured) {
    const supa = getSupabaseAdmin();
    if (!supa) return false;
    const { error } = await supa.from('audits').delete().eq('id', auditId);
    return !error;
  }
  return getStore().delete(auditId);
}

/**
 * Generate a fresh share token for an audit and persist it. Returns the new
 * token, or null if the audit doesn't exist.
 */
export async function regenerateShareToken(auditId: string): Promise<string | null> {
  const token = uuidv4().replace(/-/g, '').slice(0, 24);

  if (isSupabaseConfigured) {
    const supa = getSupabaseAdmin();
    if (!supa) return null;
    const { data } = await supa
      .from('audits')
      .update({ share_token: token, updated_at: new Date().toISOString() })
      .eq('id', auditId)
      .select('id')
      .maybeSingle();
    return data ? token : null;
  }

  const state = getStore().get(auditId);
  if (!state) return null;
  state.audit = {
    ...state.audit,
    share_token: token,
    updated_at: new Date().toISOString(),
  };
  return token;
}

/**
 * Generate a fresh invitation token for a team member and persist it. Returns
 * the new token, or null if the member doesn't exist.
 */
export async function regenerateInvitationToken(memberId: string): Promise<string | null> {
  const token = uuidv4().replace(/-/g, '').slice(0, 24);

  if (isSupabaseConfigured) {
    const supa = getSupabaseAdmin();
    if (!supa) return null;
    const { data } = await supa
      .from('team_members')
      .update({ invitation_token: token })
      .eq('id', memberId)
      .select('id')
      .maybeSingle();
    return data ? token : null;
  }

  for (const state of getStore().values()) {
    const idx = state.team_members.findIndex((m) => m.id === memberId);
    if (idx >= 0) {
      state.team_members[idx] = {
        ...state.team_members[idx],
        invitation_token: token,
      };
      return token;
    }
  }
  return null;
}

/**
 * Ensure a team member has an invitation token, generating one if missing.
 * Returns the token, or null if the member doesn't exist.
 */
export async function ensureInvitationToken(memberId: string): Promise<string | null> {
  const member = await getTeamMember(memberId);
  if (!member) return null;
  if (member.invitation_token) return member.invitation_token;
  return regenerateInvitationToken(memberId);
}

/**
 * Look up a team member by their invitation token, returning the member and
 * their parent audit. Used by the public interview page to authenticate an
 * invited interviewee without requiring a logged-in account.
 */
export async function getMemberByInvitationToken(
  token: string
): Promise<{ member: TeamMember; audit: Audit } | null> {
  if (!token) return null;

  if (isSupabaseConfigured) {
    const supa = getSupabaseAdmin();
    if (!supa) return null;
    const { data: memberRow } = await supa
      .from('team_members')
      .select('*')
      .eq('invitation_token', token)
      .maybeSingle();
    if (!memberRow) return null;
    const member = memberRow as TeamMember;
    const audit = await getAudit(member.audit_id);
    if (!audit) return null;
    return { member, audit };
  }

  for (const state of getStore().values()) {
    const member = state.team_members.find((m) => m.invitation_token === token);
    if (member) return { member, audit: state.audit };
  }
  return null;
}

export async function updateMemberStatus(
  memberId: string,
  status: InterviewStatus
): Promise<void> {
  const now = new Date().toISOString();
  const patch: Partial<TeamMember> = { interview_status: status };
  if (status === 'in_progress') patch.interview_started_at = now;
  if (status === 'completed') patch.interview_completed_at = now;

  if (isSupabaseConfigured) {
    const supa = getSupabaseAdmin();
    if (!supa) return;
    await supa.from('team_members').update(patch).eq('id', memberId);
    return;
  }

  for (const state of getStore().values()) {
    const idx = state.team_members.findIndex((m) => m.id === memberId);
    if (idx >= 0) {
      state.team_members[idx] = { ...state.team_members[idx], ...patch };
      // If any member transitions, ensure the audit status reflects it
      if (status === 'in_progress' && state.audit.status === 'setup') {
        state.audit = {
          ...state.audit,
          status: 'interviewing',
          updated_at: now,
        };
      }
      return;
    }
  }
}

export interface AddMessageInput {
  audit_id: string;
  team_member_id: string;
  role: 'agent' | 'user';
  content: string;
  message_type?: MessageType;
  topic_category?: TopicCategory;
}

export async function addMessage(input: AddMessageInput): Promise<InterviewMessage> {
  const message: InterviewMessage = {
    id: uuidv4(),
    audit_id: input.audit_id,
    team_member_id: input.team_member_id,
    role: input.role,
    content: input.content,
    message_type: input.message_type ?? (input.role === 'user' ? 'answer' : 'question'),
    topic_category: input.topic_category ?? null,
    created_at: new Date().toISOString(),
  };

  if (isSupabaseConfigured) {
    const supa = getSupabaseAdmin();
    if (!supa) throw new Error('Supabase admin client unavailable');
    await supa.from('interview_messages').insert(message);
  } else {
    const state = getStore().get(input.audit_id);
    if (!state) throw new Error(`Audit ${input.audit_id} not found in store`);
    if (!state.messages[input.team_member_id]) {
      state.messages[input.team_member_id] = [];
    }
    state.messages[input.team_member_id].push(message);
  }

  return message;
}

export async function upsertWorkflows(workflows: Workflow[]): Promise<void> {
  if (workflows.length === 0) return;
  if (isSupabaseConfigured) {
    const supa = getSupabaseAdmin();
    if (!supa) return;
    await supa.from('workflows').upsert(workflows, { onConflict: 'id' });
    return;
  }

  // Group by audit_id for efficiency
  const byAudit = new Map<string, Workflow[]>();
  for (const w of workflows) {
    const existing = byAudit.get(w.audit_id) ?? [];
    existing.push(w);
    byAudit.set(w.audit_id, existing);
  }

  for (const [auditId, list] of byAudit.entries()) {
    const state = getStore().get(auditId);
    if (!state) continue;
    for (const wf of list) {
      const existingIdx = state.workflows.findIndex((w) => w.id === wf.id);
      if (existingIdx >= 0) {
        state.workflows[existingIdx] = wf;
      } else {
        state.workflows.push(wf);
      }
    }
  }
}

export async function upsertPatterns(patterns: Pattern[]): Promise<void> {
  if (patterns.length === 0) return;
  if (isSupabaseConfigured) {
    const supa = getSupabaseAdmin();
    if (!supa) return;
    await supa.from('patterns').upsert(patterns, { onConflict: 'id' });
    return;
  }

  const byAudit = new Map<string, Pattern[]>();
  for (const p of patterns) {
    const existing = byAudit.get(p.audit_id) ?? [];
    existing.push(p);
    byAudit.set(p.audit_id, existing);
  }

  for (const [auditId, list] of byAudit.entries()) {
    const state = getStore().get(auditId);
    if (!state) continue;
    for (const p of list) {
      const existingIdx = state.patterns.findIndex((x) => x.id === p.id);
      if (existingIdx >= 0) {
        state.patterns[existingIdx] = p;
      } else {
        state.patterns.push(p);
      }
    }
  }
}

/**
 * Wipe every workflow currently stored for an audit. Used at the top of
 * runFullAnalysis so re-running the pipeline produces a clean replacement
 * set instead of accumulating stale workflows alongside fresh ones.
 */
export async function clearWorkflowsForAudit(auditId: string): Promise<void> {
  if (isSupabaseConfigured) {
    const supa = getSupabaseAdmin();
    if (!supa) return;
    await supa.from('workflows').delete().eq('audit_id', auditId);
    return;
  }
  const state = getStore().get(auditId);
  if (state) state.workflows = [];
}

/**
 * Wipe every pattern currently stored for an audit. Same idempotency reason
 * as clearWorkflowsForAudit.
 */
export async function clearPatternsForAudit(auditId: string): Promise<void> {
  if (isSupabaseConfigured) {
    const supa = getSupabaseAdmin();
    if (!supa) return;
    await supa.from('patterns').delete().eq('audit_id', auditId);
    return;
  }
  const state = getStore().get(auditId);
  if (state) state.patterns = [];
}

export async function saveReport(report: AuditReport): Promise<void> {
  if (isSupabaseConfigured) {
    const supa = getSupabaseAdmin();
    if (!supa) return;
    await supa.from('audit_reports').upsert(report, { onConflict: 'audit_id' });
    await supa
      .from('audits')
      .update({ status: 'complete', report_generated_at: new Date().toISOString() })
      .eq('id', report.audit_id);
    return;
  }
  const state = getStore().get(report.audit_id);
  if (!state) return;
  state.report = report;
  state.audit = {
    ...state.audit,
    status: 'complete',
    report_generated_at: new Date().toISOString(),
  };
}

// ---------------------------------------------------------------------------
// Demo helpers
// ---------------------------------------------------------------------------

export function getDemoAuditId(): string {
  return DEMO_AUDIT_ID;
}

export async function ensureDemoAuditExists(): Promise<string> {
  if (!isSupabaseConfigured) {
    // In-memory store always seeds the demo on first access
    getStore();
    return DEMO_AUDIT_ID;
  }

  const supa = getSupabaseAdmin();
  if (!supa) return DEMO_AUDIT_ID;

  // Check if a complete demo already exists. We treat "complete" as having at
  // least the audit row + 1 message — if any earlier seed attempt failed
  // partway through, we'll clean up and retry.
  const [auditRow, messageCount] = await Promise.all([
    supa.from('audits').select('id').eq('id', DEMO_AUDIT_ID).maybeSingle(),
    supa
      .from('interview_messages')
      .select('id', { count: 'exact', head: true })
      .eq('audit_id', DEMO_AUDIT_ID),
  ]);

  if (auditRow.data && (messageCount.count ?? 0) > 0) {
    return DEMO_AUDIT_ID;
  }

  // Clean up any partial seed before re-inserting
  if (auditRow.data) {
    // ON DELETE CASCADE handles team_members, messages, workflows, patterns,
    // and the report; just drop the audit row.
    await supa.from('audits').delete().eq('id', DEMO_AUDIT_ID);
  }

  // Build a fresh seed and remap any non-UUID IDs to real UUIDs while
  // preserving cross-references (workflow IDs in patterns + report).
  const seed = buildDemoStore();

  // Workflows — fresh UUIDs, capture old → new map
  const workflowIdMap = new Map<string, string>();
  const remappedWorkflows = seed.workflows.map((w) => {
    const newId = uuidv4();
    workflowIdMap.set(w.id, newId);
    return { ...w, id: newId };
  });

  // Patterns — fresh UUIDs; remap related_workflow_ids
  const remappedPatterns = seed.patterns.map((p) => ({
    ...p,
    id: uuidv4(),
    related_workflow_ids: (p.related_workflow_ids ?? [])
      .map((id) => workflowIdMap.get(id))
      .filter((x): x is string => Boolean(x)),
  }));

  // Messages — fresh UUIDs
  const remappedMessages = Object.values(seed.messages)
    .flat()
    .map((m) => ({ ...m, id: uuidv4() }));

  // Report — fresh UUID + remap workflow_ids inside JSONB fields
  const remappedReport = {
    ...seed.report,
    id: uuidv4(),
    top_recommendations: seed.report.top_recommendations.map((r) => ({
      ...r,
      workflow_id: workflowIdMap.get(r.workflow_id) ?? r.workflow_id,
    })),
    implementation_roadmap: seed.report.implementation_roadmap.map((phase) => ({
      ...phase,
      workflow_ids: phase.workflow_ids
        .map((id) => workflowIdMap.get(id))
        .filter((x): x is string => Boolean(x)),
    })),
  };

  // Insert in dependency order. Throw on any failure so we surface real errors
  // instead of silently leaving a partial seed.
  const auditInsert = await supa.from('audits').insert(seed.audit);
  if (auditInsert.error) throw new Error(`Seed audit: ${auditInsert.error.message}`);

  const teamInsert = await supa.from('team_members').insert(seed.team_members);
  if (teamInsert.error) throw new Error(`Seed team: ${teamInsert.error.message}`);

  if (remappedMessages.length) {
    const msgInsert = await supa
      .from('interview_messages')
      .insert(remappedMessages);
    if (msgInsert.error) throw new Error(`Seed messages: ${msgInsert.error.message}`);
  }

  if (remappedWorkflows.length) {
    const wfInsert = await supa.from('workflows').insert(remappedWorkflows);
    if (wfInsert.error) throw new Error(`Seed workflows: ${wfInsert.error.message}`);
  }

  if (remappedPatterns.length) {
    const ptInsert = await supa.from('patterns').insert(remappedPatterns);
    if (ptInsert.error) throw new Error(`Seed patterns: ${ptInsert.error.message}`);
  }

  const reportInsert = await supa.from('audit_reports').insert(remappedReport);
  if (reportInsert.error) {
    throw new Error(`Seed report: ${reportInsert.error.message}`);
  }

  return DEMO_AUDIT_ID;
}
