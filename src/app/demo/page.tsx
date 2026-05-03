import { redirect } from 'next/navigation';
import { DEMO_AUDIT_ID } from '@/data/demo-data';
import { ensureDemoAuditExists, resetDemoStore } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default async function DemoEntryPage({
  searchParams,
}: {
  searchParams: Promise<{ reset?: string }>;
}) {
  const params = await searchParams;
  if (params?.reset === '1') {
    resetDemoStore();
  }

  await ensureDemoAuditExists();
  redirect(`/audit/${DEMO_AUDIT_ID}`);
}
