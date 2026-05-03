// =============================================================================
// AuditFlow — Domain Types
// Shared types used across UI, libraries, and API routes.
// =============================================================================

export type AuditStatus = 'setup' | 'interviewing' | 'analyzing' | 'complete';
export type TeamSize = '1-5' | '6-20' | '21-50' | '50+';

export interface Audit {
  id: string;
  company_name: string;
  company_description: string | null;
  industry: string | null;
  team_size: TeamSize | null;
  status: AuditStatus;
  share_token: string | null;
  created_at: string;
  updated_at: string;
  report_generated_at: string | null;
}

export type InterviewStatus = 'pending' | 'in_progress' | 'completed';

export interface TeamMember {
  id: string;
  audit_id: string;
  name: string;
  role: string;
  department: string | null;
  email: string | null;
  interview_status: InterviewStatus;
  interview_started_at: string | null;
  interview_completed_at: string | null;
  invitation_token: string | null;
  created_at: string;
}

export type MessageRole = 'agent' | 'user';
export type MessageType =
  | 'greeting'
  | 'question'
  | 'follow_up'
  | 'answer'
  | 'summary'
  | 'closing';

export type TopicCategory =
  | 'daily_tasks'
  | 'tools_used'
  | 'pain_points'
  | 'manual_processes'
  | 'collaboration'
  | 'data_flow'
  | 'wishlist'
  | 'errors'
  | 'general';

export interface InterviewMessage {
  id: string;
  team_member_id: string;
  audit_id: string;
  role: MessageRole;
  content: string;
  message_type: MessageType;
  topic_category: TopicCategory | null;
  created_at: string;
}

export type WorkflowFrequency =
  | 'multiple_daily'
  | 'daily'
  | 'weekly'
  | 'monthly'
  | 'quarterly'
  | 'ad_hoc';

export type AutomationFeasibility = 'easy' | 'moderate' | 'complex';

export interface DataFlow {
  from: string;
  to: string;
  method: 'manual' | 'csv' | 'api' | 'email' | 'integration' | 'unknown';
}

export interface Workflow {
  id: string;
  audit_id: string;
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
  automation_score: number; // 0-10, one decimal place
  automation_feasibility: AutomationFeasibility;
  estimated_weekly_hours: number;
  estimated_annual_cost: number;
  estimated_annual_savings: number;
  estimated_implementation_cost: number;
  automation_recommendation: string;
  mentioned_by: string[];
  confidence_score: number; // 0-1
  created_at: string;
}

export type PatternType =
  | 'shared_pain_point'
  | 'data_handoff'
  | 'duplicate_effort'
  | 'tool_gap'
  | 'communication_bottleneck';

export type Severity = 'high' | 'medium' | 'low';

export interface Pattern {
  id: string;
  audit_id: string;
  pattern_type: PatternType;
  title: string;
  description: string;
  mentioned_by: string[];
  severity: Severity;
  related_workflow_ids: string[];
  evidence: string;
  automation_opportunity: string;
  created_at: string;
}

export interface RoadmapPhase {
  phase: 1 | 2 | 3;
  title: string;
  timeline: string;
  description: string;
  workflow_ids: string[];
  estimated_hours_saved_weekly: number;
  estimated_annual_savings: number;
}

export interface TopRecommendation {
  workflow_id: string;
  title: string;
  description: string;
  current_process: string;
  proposed_automation: string;
  weekly_hours_saved: number;
  annual_savings: number;
  implementation_difficulty: AutomationFeasibility;
  roi_percentage: number;
}

export interface AuditReport {
  id: string;
  audit_id: string;
  executive_summary: string;
  total_estimated_weekly_hours: number;
  total_estimated_annual_savings: number;
  total_workflows_identified: number;
  total_patterns_detected: number;
  top_recommendations: TopRecommendation[];
  implementation_roadmap: RoadmapPhase[];
  systemic_themes: string[];
  full_report_json: Record<string, unknown>;
  created_at: string;
}

// =============================================================================
// Internal analysis types (used by interview-engine + analyzer)
// =============================================================================

export interface ExtractedData {
  tasks: string[];
  tools: string[];
  pain_points: string[];
  handoffs: string[];
  time_estimates: Record<string, string>;
  data_flows: DataFlow[];
  errors_mentioned: string[];
  wishes: string[];
}

export interface InterviewState {
  topics_covered: TopicCategory[];
  topics_remaining: TopicCategory[];
  follow_up_needed: boolean;
  follow_up_topic: string | null;
  should_transition: boolean;
  should_close: boolean;
  next_action: 'follow_up' | 'new_topic' | 'close' | 'greeting';
  exchange_count: number;
  extracted_data: ExtractedData;
}

// =============================================================================
// API request/response shapes
// =============================================================================

export interface CreateAuditRequest {
  company_name: string;
  company_description?: string;
  industry?: string;
  team_size?: TeamSize;
  team_members: Array<{
    name: string;
    role: string;
    department?: string;
    email?: string;
  }>;
}

export interface InterviewMessageRequest {
  audit_id: string;
  team_member_id: string;
  user_message: string;
}

export interface InterviewMessageResponse {
  agent_message: string;
  is_closing: boolean;
  exchange_count: number;
  topics_covered: TopicCategory[];
  extracted: ExtractedData;
}

// =============================================================================
// Hydrated views — for UI consumption with joined data
// =============================================================================

export interface TeamMemberWithStats extends TeamMember {
  message_count: number;
  workflows_identified: number;
  primary_pain_point: string | null;
}

export interface AuditWithMembers extends Audit {
  team_members: TeamMemberWithStats[];
  workflows: Workflow[];
  patterns: Pattern[];
  report: AuditReport | null;
}

// =============================================================================
// Build-this-automation plan — generated on demand by Claude for a workflow
// =============================================================================

export interface BuildThisArchitectureStep {
  step: number;
  title: string;
  description: string;
  tools: string[];
}

export interface BuildThisDataFlow {
  from: string;
  to: string;
  trigger: string;
}

export interface BuildThisAutomationPlan {
  title: string;
  summary: string;
  architecture: BuildThisArchitectureStep[];
  apis_required: string[];
  data_flows: BuildThisDataFlow[];
  estimated_dev_time_days: number;
  estimated_implementation_cost: number;
  risks: string[];
  first_milestone: string;
}

// =============================================================================
// Cross-audit benchmarks — aggregate stats across audits
// =============================================================================

export interface BenchmarkPatternType {
  type: PatternType;
  count: number;
}

export interface BenchmarksResponse {
  count: number;
  avg_weekly_hours_saved: number;
  avg_annual_savings: number;
  avg_workflows_count: number;
  avg_score: number;
  top_pattern_types: BenchmarkPatternType[];
  filter?: { industry?: string; team_size?: string };
}
