/**
 * AuditFlow access-control helper.
 *
 * Today AuditFlow has no user accounts — there is one operator (the auditor)
 * and any number of public visitors. Audits are gated by an unguessable
 * `share_token`. The demo audit is always public so prospects can explore
 * the product without friction.
 *
 * This module centralises the "can this caller see/modify this audit?"
 * check. When auth is added later, gate this on user_id ownership in addition
 * to the share-token path so links keep working for collaborators.
 */

import { getAudit, isDemoAudit } from './store';
import type { Audit } from '@/types';

export interface VerifyAuditAccessOptions {
  /** Token supplied by the caller (e.g. ?token= on the share link). */
  token?: string | null;
  /**
   * If true, also require the token to be present. Use for endpoints that
   * are sensitive (mutations) where the operator should always supply a token
   * once we know how it'll be plumbed end-to-end.
   *
   * Currently the API endpoints leave this off so the existing routes keep
   * working in the single-user demo mode.
   */
  requireToken?: boolean;
}

export interface VerifyAuditAccessResult {
  allowed: boolean;
  audit: Audit | null;
  reason?: 'not_found' | 'token_required' | 'token_mismatch';
}

/**
 * Verify a caller is allowed to see/operate on an audit.
 *
 * Allows the caller when:
 *   - the audit is the public demo,
 *   - the supplied token matches the audit's share_token,
 *   - or no token is supplied AND requireToken is false. (Open by default
 *     for the current single-user demo. When auth lands, callers should
 *     pass requireToken: true OR a logged-in user_id check should sit on
 *     top of this helper.)
 */
export async function verifyAuditAccess(
  auditId: string,
  options: VerifyAuditAccessOptions = {}
): Promise<VerifyAuditAccessResult> {
  const audit = await getAudit(auditId);
  if (!audit) {
    return { allowed: false, audit: null, reason: 'not_found' };
  }

  // Demo is always public.
  if (isDemoAudit(auditId)) {
    return { allowed: true, audit };
  }

  const token = options.token?.trim() || null;

  // Token match — always allowed.
  if (token && audit.share_token && token === audit.share_token) {
    return { allowed: true, audit };
  }

  if (options.requireToken) {
    if (!token) {
      return { allowed: false, audit, reason: 'token_required' };
    }
    return { allowed: false, audit, reason: 'token_mismatch' };
  }

  // Open-by-default in the current single-user mode. When auth is added later,
  // gate this on user_id ownership.
  return { allowed: true, audit };
}
