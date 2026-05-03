import { notFound } from 'next/navigation';
import { AuditNav } from '@/components/audit/AuditNav';
import { AuditDashboardLive } from '@/components/audit/AuditDashboardLive';
import { getAuditWithMembers } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default async function AuditDashboardPage({
  params,
}: {
  params: Promise<{ auditId: string }>;
}) {
  const { auditId } = await params;
  const audit = await getAuditWithMembers(auditId);

  if (!audit) {
    notFound();
  }

  return (
    <div className="min-h-screen crosshatch-bg">
      <AuditNav
        auditId={audit.id}
        companyName={audit.company_name}
        status={audit.status}
        currentSection="dashboard"
      />
      <main className="container-content py-12">
        <AuditDashboardLive initial={audit} />
      </main>
    </div>
  );
}
