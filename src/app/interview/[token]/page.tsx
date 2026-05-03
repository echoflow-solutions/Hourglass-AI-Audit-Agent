import { notFound, redirect } from 'next/navigation';
import { getMemberByInvitationToken } from '@/lib/store';

export const dynamic = 'force-dynamic';

/**
 * Public invitation page. Accepts an `invitation_token` from the URL,
 * resolves it to a team member, and redirects them to the chat page for
 * their interview. The auditor sends a team member an invite URL like
 *   /interview/abc123def456
 * and they land here, get verified, and proceed to chat.
 */
export default async function InvitationLandingPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const safeToken = (token ?? '').trim();
  if (!safeToken) notFound();

  const result = await getMemberByInvitationToken(safeToken);
  if (!result) notFound();

  redirect(`/audit/${result.audit.id}/interview/${result.member.id}`);
}
