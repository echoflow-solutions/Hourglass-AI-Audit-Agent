-- =============================================================================
-- AuditFlow Initial Schema
-- Each audit represents one company being assessed end-to-end.
-- =============================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- audits: top-level container per engagement
-- ---------------------------------------------------------------------------
create table if not exists audits (
  id uuid default gen_random_uuid() primary key,
  company_name text not null,
  company_description text,
  industry text,
  team_size text,
  status text default 'setup' check (status in ('setup','interviewing','analyzing','complete')),
  share_token text unique,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  report_generated_at timestamptz
);

create index if not exists idx_audits_status on audits(status);
create index if not exists idx_audits_created_at on audits(created_at desc);
create index if not exists idx_audits_share_token on audits(share_token);

-- ---------------------------------------------------------------------------
-- team_members: people interviewed within an audit
-- ---------------------------------------------------------------------------
create table if not exists team_members (
  id uuid default gen_random_uuid() primary key,
  audit_id uuid references audits(id) on delete cascade,
  name text not null,
  role text not null,
  department text,
  email text,
  interview_status text default 'pending' check (interview_status in ('pending','in_progress','completed')),
  interview_started_at timestamptz,
  interview_completed_at timestamptz,
  invitation_token text unique,
  created_at timestamptz default now()
);

create index if not exists idx_team_members_audit on team_members(audit_id);
create index if not exists idx_team_members_status on team_members(interview_status);
create index if not exists idx_team_members_invitation_token on team_members(invitation_token);

-- ---------------------------------------------------------------------------
-- interview_messages: ordered chat history per team member
-- ---------------------------------------------------------------------------
create table if not exists interview_messages (
  id uuid default gen_random_uuid() primary key,
  team_member_id uuid references team_members(id) on delete cascade,
  audit_id uuid references audits(id) on delete cascade,
  role text not null check (role in ('agent','user')),
  content text not null,
  message_type text default 'question' check (
    message_type in ('greeting','question','follow_up','answer','summary','closing')
  ),
  topic_category text check (
    topic_category in ('daily_tasks','tools_used','pain_points','manual_processes','collaboration','data_flow','wishlist','errors','general')
  ),
  created_at timestamptz default now()
);

create index if not exists idx_messages_member on interview_messages(team_member_id, created_at);
create index if not exists idx_messages_audit on interview_messages(audit_id, created_at);

-- ---------------------------------------------------------------------------
-- workflows: structured workflow data extracted from interviews
-- ---------------------------------------------------------------------------
create table if not exists workflows (
  id uuid default gen_random_uuid() primary key,
  audit_id uuid references audits(id) on delete cascade,
  name text not null,
  description text,
  department text,
  frequency text check (frequency in ('multiple_daily','daily','weekly','monthly','quarterly','ad_hoc')),
  estimated_time_minutes numeric(8,2),
  tools_involved text[] default '{}',
  people_involved text[] default '{}',
  manual_steps text[] default '{}',
  pain_points text[] default '{}',
  data_sources text[] default '{}',
  data_destinations text[] default '{}',
  automation_score numeric(3,1),
  automation_feasibility text check (automation_feasibility in ('easy','moderate','complex')),
  estimated_weekly_hours numeric(4,1),
  estimated_annual_cost numeric(10,2),
  estimated_annual_savings numeric(10,2),
  estimated_implementation_cost numeric(10,2),
  automation_recommendation text,
  mentioned_by text[] default '{}',
  confidence_score numeric(3,2),
  created_at timestamptz default now()
);

create index if not exists idx_workflows_audit on workflows(audit_id);
create index if not exists idx_workflows_score on workflows(automation_score desc);

-- ---------------------------------------------------------------------------
-- patterns: cross-interview patterns surfaced by analyzer
-- ---------------------------------------------------------------------------
create table if not exists patterns (
  id uuid default gen_random_uuid() primary key,
  audit_id uuid references audits(id) on delete cascade,
  pattern_type text check (
    pattern_type in ('shared_pain_point','data_handoff','duplicate_effort','tool_gap','communication_bottleneck')
  ),
  title text not null,
  description text,
  mentioned_by text[] default '{}',
  severity text check (severity in ('high','medium','low')),
  related_workflow_ids uuid[] default '{}',
  evidence text,
  automation_opportunity text,
  created_at timestamptz default now()
);

create index if not exists idx_patterns_audit on patterns(audit_id);
create index if not exists idx_patterns_severity on patterns(severity);

-- ---------------------------------------------------------------------------
-- audit_reports: final compiled report per audit
-- ---------------------------------------------------------------------------
create table if not exists audit_reports (
  id uuid default gen_random_uuid() primary key,
  audit_id uuid references audits(id) on delete cascade,
  executive_summary text,
  total_estimated_weekly_hours numeric(6,1),
  total_estimated_annual_savings numeric(12,2),
  total_workflows_identified integer,
  total_patterns_detected integer,
  top_recommendations jsonb default '[]',
  implementation_roadmap jsonb default '[]',
  systemic_themes jsonb default '[]',
  full_report_json jsonb,
  created_at timestamptz default now()
);

create unique index if not exists idx_reports_audit on audit_reports(audit_id);

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------
create or replace function touch_updated_at() returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_audits_updated_at on audits;
create trigger trg_audits_updated_at before update on audits
  for each row execute function touch_updated_at();

-- ---------------------------------------------------------------------------
-- Realtime publication so dashboards receive live updates
-- ---------------------------------------------------------------------------
alter publication supabase_realtime add table audits;
alter publication supabase_realtime add table team_members;
alter publication supabase_realtime add table interview_messages;
alter publication supabase_realtime add table workflows;
alter publication supabase_realtime add table patterns;
alter publication supabase_realtime add table audit_reports;
