import type { Metadata } from 'next';
import { NewAuditForm } from '@/components/audit/NewAuditForm';

export const metadata: Metadata = {
  title: 'New Audit · AuditFlow',
  description:
    'Set up a new AI efficiency audit. Add the company and the team you want the agent to interview.',
};

export default function NewAuditPage() {
  return (
    <main className="relative min-h-screen overflow-x-hidden">
      <div className="container-content py-16 md:py-20">
        <div className="mx-auto max-w-[860px]">
          <NewAuditForm />
        </div>
      </div>
    </main>
  );
}
