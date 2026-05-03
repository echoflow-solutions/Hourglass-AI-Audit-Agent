import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, Database, Plus, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { AuditListCard } from '@/components/audit/AuditListCard';
import { listAudits, getTeamMembers } from '@/lib/store';
import { isSupabaseConfigured } from '@/lib/supabase';

export const metadata: Metadata = {
  title: 'All audits · AuditFlow',
  description:
    'Browse every audit you have started, including the demo. Click any to open its dashboard.',
};

export const dynamic = 'force-dynamic';

export default async function AuditsPage() {
  const audits = await listAudits();

  // Hydrate team members per audit so each card can show progress
  const teams = await Promise.all(
    audits.map((a) => getTeamMembers(a.id))
  );

  const live = audits.filter(
    (a) => a.id !== '00000000-0000-4000-a000-000000000001'
  );
  const demo = audits.filter(
    (a) => a.id === '00000000-0000-4000-a000-000000000001'
  );

  return (
    <main className="relative min-h-screen overflow-x-hidden">
      <div className="container-content py-16 md:py-20">
        <div className="mx-auto max-w-[1100px]">
          {/* Back link */}
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-[13px] text-hourglass-muted hover:text-hourglass-black transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2.2} />
            Back to home
          </Link>

          {/* Header */}
          <div className="mt-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="eyebrow">Your audits</p>
              <h1 className="mt-5 font-display text-[42px] md:text-[52px] font-extrabold leading-[1.04] tracking-[-0.034em] text-hourglass-black">
                Every audit, in one place.
              </h1>
              <p className="mt-5 max-w-prose text-[16px] leading-relaxed text-hourglass-body">
                The demo audit is always available. Live audits you create
                appear here as you go. Click any to open its dashboard.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <Link href="/audit/new">
                <Button size="md" leadingIcon={<Plus className="h-4 w-4" />}>
                  New audit
                </Button>
              </Link>
            </div>
          </div>

          {/* Persistence notice */}
          <PersistenceNotice />

          {/* Live audits */}
          <section className="mt-12">
            <SectionHeader
              eyebrow="Live audits"
              title={
                live.length === 0
                  ? 'No live audits yet'
                  : `${live.length} live ${live.length === 1 ? 'audit' : 'audits'}`
              }
              description={
                live.length === 0
                  ? 'Create your first real audit to interview a team and generate a report.'
                  : 'Audits you have created. Each runs the full agentic interview, analysis, and report flow.'
              }
            />
            {live.length === 0 ? (
              <EmptyLive />
            ) : (
              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {live.map((audit) => {
                  const team = teams[audits.indexOf(audit)] ?? [];
                  return (
                    <AuditListCard
                      key={audit.id}
                      audit={audit}
                      team={team}
                    />
                  );
                })}
              </div>
            )}
          </section>

          {/* Demo */}
          {demo.length > 0 && (
            <section className="mt-14">
              <SectionHeader
                eyebrow="Sample data"
                title="Demo audit"
                description="Fictional Melbourne coffee roastery, four team members, fully populated. Use it to see the full flow without setting anything up."
              />
              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {demo.map((audit) => {
                  const team = teams[audits.indexOf(audit)] ?? [];
                  return (
                    <AuditListCard
                      key={audit.id}
                      audit={audit}
                      team={team}
                    />
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </div>
    </main>
  );
}

function SectionHeader({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <div className="space-y-2">
      <p className="text-eyebrow uppercase text-hourglass-green">{eyebrow}</p>
      <h2 className="font-display text-[22px] font-semibold tracking-tight text-hourglass-black">
        {title}
      </h2>
      <p className="max-w-prose text-[13.5px] leading-relaxed text-hourglass-muted">
        {description}
      </p>
    </div>
  );
}

function EmptyLive() {
  return (
    <div className="mt-6 rounded-card border border-dashed border-hourglass-border bg-hourglass-bg/40 px-8 py-12 text-center">
      <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-white text-hourglass-muted border border-hourglass-border-soft">
        <Sparkles className="h-4 w-4" strokeWidth={2} />
      </span>
      <p className="mt-4 text-[14px] text-hourglass-body">
        Create your first live audit to see it here.
      </p>
      <div className="mt-5">
        <Link href="/audit/new">
          <Button size="sm" showArrow>
            Start an audit
          </Button>
        </Link>
      </div>
    </div>
  );
}

function PersistenceNotice() {
  if (isSupabaseConfigured) return null;

  return (
    <div className="mt-8 flex items-start gap-3 rounded-card border border-amber-100 bg-amber-50/60 px-4 py-3.5">
      <span className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-md bg-amber-100 text-amber-700">
        <Database className="h-3 w-3" strokeWidth={2.4} />
      </span>
      <div className="text-[12.5px] leading-relaxed text-amber-900">
        <p className="font-medium">Running in in-memory mode</p>
        <p className="mt-0.5 text-amber-800/85">
          Live audits are stored in process memory and reset on server
          restart. To persist real audits across sessions, configure Supabase
          in your <code className="font-mono text-[11px]">.env.local</code>.
          See the README for setup steps.
        </p>
      </div>
    </div>
  );
}
