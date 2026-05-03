'use client';

/**
 * useAuditRealtime
 *
 * Subscribes to Supabase realtime changes scoped to a single audit and merges
 * incoming events into a local copy of the AuditWithMembers payload that the
 * server first rendered. The hook degrades gracefully — if Supabase is not
 * configured or the subscription fails to connect, the initial server data is
 * returned unchanged with `isLive: false`.
 *
 * Tables watched (filtered to `audit_id` where applicable):
 *   - audits             → patches the top-level audit row
 *   - team_members       → adds / updates / removes a member
 *   - interview_messages → keeps a per-member message count and bumps the
 *                          parent member's `message_count` field
 *   - workflows          → adds / updates / removes a workflow
 *   - patterns           → adds / updates / removes a pattern
 *   - audit_reports      → patches `report`
 *
 * `team_members[i].message_count` and `workflows_identified` are recomputed
 * locally whenever the underlying data changes so the dashboard cards stay in
 * sync without a roundtrip.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { getSupabaseBrowser } from '@/lib/supabase';
import type {
  AuditWithMembers,
  AuditReport,
  InterviewMessage,
  Pattern,
  TeamMember,
  TeamMemberWithStats,
  Workflow,
} from '@/types';

export interface UseAuditRealtimeOptions {
  auditId: string;
  initial: AuditWithMembers;
}

export interface UseAuditRealtimeResult {
  audit: AuditWithMembers;
  isLive: boolean;
  lastUpdate: number | null;
}

// ----------------------------------------------------------------------------
// Internal state shape — we keep "raw" lists for team_members and a
// per-member message-count map separately, then derive `TeamMemberWithStats`
// on the fly. That makes UPDATE/INSERT events on `interview_messages` cheap.
// ----------------------------------------------------------------------------

interface InternalState {
  audit: Omit<AuditWithMembers, 'team_members' | 'workflows' | 'patterns' | 'report'>;
  team_members_raw: TeamMember[];
  message_counts: Record<string, number>;
  workflows: Workflow[];
  patterns: Pattern[];
  report: AuditReport | null;
  // Captured from the initial server-rendered payload so we can preserve
  // `primary_pain_point` for completed members where we don't get message
  // bodies streamed back to the client.
  initial_member_stats: Record<
    string,
    Pick<TeamMemberWithStats, 'message_count' | 'workflows_identified' | 'primary_pain_point'>
  >;
}

function buildInitialState(initial: AuditWithMembers): InternalState {
  const initial_member_stats: InternalState['initial_member_stats'] = {};
  const message_counts: Record<string, number> = {};
  for (const m of initial.team_members) {
    initial_member_stats[m.id] = {
      message_count: m.message_count,
      workflows_identified: m.workflows_identified,
      primary_pain_point: m.primary_pain_point,
    };
    message_counts[m.id] = m.message_count;
  }

  // Strip the hydrated stats so we treat team_members_raw as the source of truth.
  const team_members_raw: TeamMember[] = initial.team_members.map((m) => {
    const {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      message_count,
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      workflows_identified,
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      primary_pain_point,
      ...rest
    } = m;
    return rest;
  });

  const {
    team_members: _t,
    workflows: _w,
    patterns: _p,
    report: _r,
    ...auditOnly
  } = initial;
  void _t;
  void _w;
  void _p;
  void _r;

  return {
    audit: auditOnly,
    team_members_raw,
    message_counts,
    workflows: [...initial.workflows],
    patterns: [...initial.patterns],
    report: initial.report,
    initial_member_stats,
  };
}

function deriveTeamMembersWithStats(state: InternalState): TeamMemberWithStats[] {
  return state.team_members_raw.map((m) => {
    const seed = state.initial_member_stats[m.id];
    const live_message_count = state.message_counts[m.id] ?? seed?.message_count ?? 0;
    const memberWorkflows = state.workflows.filter((w) =>
      w.mentioned_by.includes(m.name)
    );
    const workflows_identified = memberWorkflows.length || seed?.workflows_identified || 0;
    const primary_pain_point =
      memberWorkflows.flatMap((w) => w.pain_points).find(Boolean) ??
      seed?.primary_pain_point ??
      null;

    return {
      ...m,
      message_count: live_message_count,
      workflows_identified,
      primary_pain_point,
    };
  });
}

function buildPublicSnapshot(state: InternalState): AuditWithMembers {
  return {
    ...state.audit,
    team_members: deriveTeamMembersWithStats(state),
    workflows: state.workflows,
    patterns: state.patterns,
    report: state.report,
  };
}

// ----------------------------------------------------------------------------
// Hook
// ----------------------------------------------------------------------------

export function useAuditRealtime(
  opts: UseAuditRealtimeOptions
): UseAuditRealtimeResult {
  const { auditId, initial } = opts;

  // Internal mutable state — we never mutate React state directly; all updates
  // go through `setSnapshot` after applying the change to a fresh object.
  const stateRef = useRef<InternalState>(buildInitialState(initial));
  const [snapshot, setSnapshot] = useState<AuditWithMembers>(initial);
  const [isLive, setIsLive] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<number | null>(null);

  // If the parent ever swaps in a fresh `initial` (e.g. after a hard refresh)
  // we want to reset our derived state. Cheapest signal is a JSON compare on
  // the audit id + updated_at.
  const initialKey = `${initial.id}::${initial.updated_at}`;
  useEffect(() => {
    stateRef.current = buildInitialState(initial);
    setSnapshot(initial);
    // We deliberately don't reset isLive/lastUpdate — the realtime channel
    // is independent of the SSR payload.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialKey]);

  useEffect(() => {
    const supa = getSupabaseBrowser();
    if (!supa) {
      setIsLive(false);
      return;
    }

    const applyAndPublish = (mutator: (s: InternalState) => void) => {
      mutator(stateRef.current);
      setSnapshot(buildPublicSnapshot(stateRef.current));
      setLastUpdate(Date.now());
    };

    const channel = supa
      .channel(`audit-${auditId}`)
      // ----- audits -----
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'audits',
          filter: `id=eq.${auditId}`,
        },
        (payload) => {
          const next = payload.new as Partial<typeof stateRef.current.audit>;
          applyAndPublish((s) => {
            s.audit = { ...s.audit, ...next };
          });
        }
      )
      // ----- team_members -----
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'team_members',
          filter: `audit_id=eq.${auditId}`,
        },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            const row = payload.new as TeamMember;
            applyAndPublish((s) => {
              if (!s.team_members_raw.some((m) => m.id === row.id)) {
                s.team_members_raw = [...s.team_members_raw, row];
                if (s.message_counts[row.id] === undefined) {
                  s.message_counts[row.id] = 0;
                }
              }
            });
          } else if (payload.eventType === 'UPDATE') {
            const row = payload.new as TeamMember;
            applyAndPublish((s) => {
              s.team_members_raw = s.team_members_raw.map((m) =>
                m.id === row.id ? { ...m, ...row } : m
              );
            });
          } else if (payload.eventType === 'DELETE') {
            const row = payload.old as Partial<TeamMember>;
            if (!row?.id) return;
            applyAndPublish((s) => {
              s.team_members_raw = s.team_members_raw.filter((m) => m.id !== row.id);
              delete s.message_counts[row.id as string];
            });
          }
        }
      )
      // ----- interview_messages -----
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'interview_messages',
          filter: `audit_id=eq.${auditId}`,
        },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            const row = payload.new as InterviewMessage;
            applyAndPublish((s) => {
              s.message_counts[row.team_member_id] =
                (s.message_counts[row.team_member_id] ?? 0) + 1;
            });
          } else if (payload.eventType === 'DELETE') {
            const row = payload.old as Partial<InterviewMessage>;
            if (!row?.team_member_id) return;
            applyAndPublish((s) => {
              const cur = s.message_counts[row.team_member_id as string] ?? 0;
              s.message_counts[row.team_member_id as string] = Math.max(0, cur - 1);
            });
          }
          // UPDATEs on messages don't change the count; ignore.
        }
      )
      // ----- workflows -----
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'workflows',
          filter: `audit_id=eq.${auditId}`,
        },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            const row = payload.new as Workflow;
            applyAndPublish((s) => {
              if (!s.workflows.some((w) => w.id === row.id)) {
                s.workflows = sortWorkflows([...s.workflows, row]);
              }
            });
          } else if (payload.eventType === 'UPDATE') {
            const row = payload.new as Workflow;
            applyAndPublish((s) => {
              s.workflows = sortWorkflows(
                s.workflows.map((w) => (w.id === row.id ? row : w))
              );
            });
          } else if (payload.eventType === 'DELETE') {
            const row = payload.old as Partial<Workflow>;
            if (!row?.id) return;
            applyAndPublish((s) => {
              s.workflows = s.workflows.filter((w) => w.id !== row.id);
            });
          }
        }
      )
      // ----- patterns -----
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'patterns',
          filter: `audit_id=eq.${auditId}`,
        },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            const row = payload.new as Pattern;
            applyAndPublish((s) => {
              if (!s.patterns.some((p) => p.id === row.id)) {
                s.patterns = [...s.patterns, row];
              }
            });
          } else if (payload.eventType === 'UPDATE') {
            const row = payload.new as Pattern;
            applyAndPublish((s) => {
              s.patterns = s.patterns.map((p) => (p.id === row.id ? row : p));
            });
          } else if (payload.eventType === 'DELETE') {
            const row = payload.old as Partial<Pattern>;
            if (!row?.id) return;
            applyAndPublish((s) => {
              s.patterns = s.patterns.filter((p) => p.id !== row.id);
            });
          }
        }
      )
      // ----- audit_reports -----
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'audit_reports',
          filter: `audit_id=eq.${auditId}`,
        },
        (payload) => {
          if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
            const row = payload.new as AuditReport;
            applyAndPublish((s) => {
              s.report = row;
            });
          } else if (payload.eventType === 'DELETE') {
            applyAndPublish((s) => {
              s.report = null;
            });
          }
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          setIsLive(true);
        } else if (
          status === 'CLOSED' ||
          status === 'CHANNEL_ERROR' ||
          status === 'TIMED_OUT'
        ) {
          setIsLive(false);
        }
      });

    return () => {
      setIsLive(false);
      // Fire-and-forget; supabase handles the async cleanup internally.
      void supa.removeChannel(channel);
    };
  }, [auditId]);

  return useMemo(
    () => ({ audit: snapshot, isLive, lastUpdate }),
    [snapshot, isLive, lastUpdate]
  );
}

// ----------------------------------------------------------------------------

function sortWorkflows(arr: Workflow[]): Workflow[] {
  return [...arr].sort((a, b) => b.automation_score - a.automation_score);
}
