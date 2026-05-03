'use client';

/**
 * AuditDashboardLive
 *
 * Thin client wrapper around the server-rendered `<AuditDashboard>`. It
 * receives the SSR snapshot, opens a Supabase realtime channel scoped to this
 * audit, and re-renders the dashboard from the merged snapshot.
 *
 * The dashboard itself remains a server component so the first paint is fast
 * and SEO-friendly; this wrapper only hydrates the live behaviour.
 */

import { AuditDashboard } from '@/components/audit/AuditDashboard';
import { useAuditRealtime } from '@/hooks/useAuditRealtime';
import type { AuditWithMembers } from '@/types';

export interface AuditDashboardLiveProps {
  initial: AuditWithMembers;
}

export function AuditDashboardLive({ initial }: AuditDashboardLiveProps) {
  const { audit, isLive, lastUpdate } = useAuditRealtime({
    auditId: initial.id,
    initial,
  });

  return (
    <AuditDashboard
      audit={audit}
      liveStatus={{ isLive, lastUpdate }}
    />
  );
}
