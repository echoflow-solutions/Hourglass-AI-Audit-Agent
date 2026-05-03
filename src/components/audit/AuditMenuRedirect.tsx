'use client';

import { useRouter } from 'next/navigation';
import { AuditMenu } from './AuditMenu';

export interface AuditMenuRedirectProps {
  auditId: string;
  currentName: string;
  /** Where to navigate after a successful delete. Defaults to /audits. */
  redirectTo?: string;
  variant?: 'card' | 'solid';
  className?: string;
}

/**
 * Thin client wrapper that lets server components mount the AuditMenu while
 * still controlling the post-delete redirect via a string prop. Function props
 * cannot cross the server/client boundary, so this is the cleanest seam.
 */
export function AuditMenuRedirect({
  auditId,
  currentName,
  redirectTo = '/audits',
  variant = 'solid',
  className,
}: AuditMenuRedirectProps) {
  const router = useRouter();
  return (
    <AuditMenu
      auditId={auditId}
      currentName={currentName}
      variant={variant}
      className={className}
      onDeleted={() => {
        router.replace(redirectTo);
        router.refresh();
      }}
    />
  );
}
