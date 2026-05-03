import {
  Hourglass,
  Check,
  Sparkles,
  Network,
  TrendingUp,
} from 'lucide-react';

/**
 * Stylised "live audit" preview that anchors the right side of the hero.
 * Built from real Tailwind primitives to feel like the product itself.
 *
 * Composition:
 *  - main dashboard card (centre)
 *  - floating insight chip top-right
 *  - floating chat snippet bottom-left, slightly behind / offset
 *  - soft green glow underneath everything
 */

const TEAM = [
  {
    name: 'Sarah Chen',
    role: 'Operations',
    initials: 'SC',
    status: 'completed' as const,
    workflows: 4,
  },
  {
    name: 'James Okonkwo',
    role: 'Customer Service',
    initials: 'JO',
    status: 'completed' as const,
    workflows: 3,
  },
  {
    name: 'Priya Sharma',
    role: 'Finance',
    initials: 'PS',
    status: 'in_progress' as const,
    workflows: 2,
  },
  {
    name: 'Tom Bradley',
    role: 'Inventory',
    initials: 'TB',
    status: 'pending' as const,
    workflows: 0,
  },
];

const STATUS_DOT: Record<(typeof TEAM)[number]['status'], string> = {
  completed: 'bg-hourglass-green',
  in_progress: 'bg-amber-400',
  pending: 'bg-gray-300',
};

const STATUS_LABEL: Record<(typeof TEAM)[number]['status'], string> = {
  completed: 'Done',
  in_progress: 'Live',
  pending: 'Pending',
};

export function HeroVisual() {
  return (
    <div className="relative mx-auto w-full max-w-[520px] lg:mx-0 lg:max-w-none">
      {/* Soft green ambient glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute -inset-8 -z-10 rounded-[40px] opacity-70 blur-3xl"
        style={{
          background:
            'radial-gradient(60% 50% at 60% 40%, rgba(61, 155, 127, 0.18) 0%, transparent 70%)',
        }}
      />

      {/* Background offset card (depth) */}
      <div
        aria-hidden
        className="absolute -right-3 -bottom-3 h-full w-full rounded-card border border-hourglass-border/70 bg-white/40 shadow-card"
      />

      {/* MAIN dashboard card */}
      <div className="relative rounded-card border border-hourglass-border bg-white shadow-card-hover">
        {/* Card header */}
        <div className="flex items-center justify-between border-b border-hourglass-border-soft px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-hourglass-black text-white">
              <Hourglass className="h-3.5 w-3.5" strokeWidth={2.4} />
            </div>
            <div className="leading-tight">
              <div className="text-[13px] font-medium text-hourglass-black">
                Freshly Pressed
              </div>
              <div className="text-[11px] text-hourglass-muted">
                Audit · 2 of 4 complete
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1.5 rounded-pill bg-hourglass-green-light px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-hourglass-green">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-hourglass-green opacity-60" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-hourglass-green" />
            </span>
            Live
          </div>
        </div>

        {/* Team list */}
        <div className="px-5 py-4">
          <div className="mb-3 text-[10px] font-medium uppercase tracking-[0.14em] text-hourglass-muted">
            Team
          </div>
          <div className="space-y-2.5">
            {TEAM.map((m) => (
              <div
                key={m.name}
                className="flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-hourglass-green-light text-[11px] font-semibold text-hourglass-green ring-1 ring-white">
                    {m.initials}
                  </div>
                  <div className="leading-tight">
                    <div className="text-[12.5px] font-medium text-hourglass-black">
                      {m.name}
                    </div>
                    <div className="text-[11px] text-hourglass-muted">
                      {m.role}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] tabular-nums text-hourglass-muted">
                    {m.workflows > 0 ? `${m.workflows} flows` : '—'}
                  </span>
                  <span
                    className={`flex items-center gap-1.5 rounded-pill px-2 py-0.5 text-[10px] font-medium ${
                      m.status === 'completed'
                        ? 'bg-hourglass-green-light text-hourglass-green'
                        : m.status === 'in_progress'
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-gray-50 text-gray-500'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[m.status]} ${m.status === 'in_progress' ? 'animate-pulse' : ''}`}
                    />
                    {STATUS_LABEL[m.status]}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer stats */}
        <div className="grid grid-cols-3 border-t border-hourglass-border-soft text-center">
          <div className="border-r border-hourglass-border-soft px-3 py-3">
            <div className="font-mono text-[15px] font-medium tabular-nums text-hourglass-black">
              67
            </div>
            <div className="mt-0.5 text-[10px] uppercase tracking-wider text-hourglass-muted">
              hrs/wk
            </div>
          </div>
          <div className="border-r border-hourglass-border-soft px-3 py-3">
            <div className="font-mono text-[15px] font-medium tabular-nums text-hourglass-black">
              10
            </div>
            <div className="mt-0.5 text-[10px] uppercase tracking-wider text-hourglass-muted">
              workflows
            </div>
          </div>
          <div className="px-3 py-3">
            <div className="font-mono text-[15px] font-medium tabular-nums text-hourglass-green">
              $178K
            </div>
            <div className="mt-0.5 text-[10px] uppercase tracking-wider text-hourglass-muted">
              annual
            </div>
          </div>
        </div>
      </div>

      {/* Floating insight chip — top right */}
      <div className="absolute -top-4 -right-4 hidden rounded-card border border-hourglass-border bg-white px-3.5 py-2.5 shadow-card-hover sm:block">
        <div className="flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-md bg-hourglass-green-light text-hourglass-green">
            <Sparkles className="h-3.5 w-3.5" strokeWidth={2.4} />
          </div>
          <div className="leading-tight">
            <div className="text-[10px] uppercase tracking-wider text-hourglass-muted">
              Pattern detected
            </div>
            <div className="text-[12px] font-medium text-hourglass-black">
              Stripe refunds invisible to Xero
            </div>
          </div>
        </div>
      </div>

      {/* Floating ROI pill — top-left */}
      <div className="absolute -top-3 -left-5 hidden items-center gap-2 rounded-pill border border-hourglass-green/25 bg-white px-3 py-1.5 shadow-card sm:flex">
        <TrendingUp className="h-3.5 w-3.5 text-hourglass-green" strokeWidth={2.4} />
        <span className="font-mono text-[12px] font-medium tabular-nums text-hourglass-black">
          +$32K/yr
        </span>
        <span className="text-[10px] uppercase tracking-wider text-hourglass-muted">
          quick win
        </span>
      </div>

      {/* Floating chat snippet — bottom right, behind the card */}
      <div className="absolute -bottom-7 right-2 hidden max-w-[280px] rounded-card border border-hourglass-border-soft bg-white/95 px-4 py-3 shadow-card backdrop-blur-sm md:block">
        <div className="mb-1.5 flex items-center gap-2">
          <div className="flex h-5 w-5 items-center justify-center rounded-full bg-hourglass-green-light">
            <Hourglass className="h-2.5 w-2.5 text-hourglass-green" strokeWidth={2.4} />
          </div>
          <span className="text-[10px] uppercase tracking-wider text-hourglass-muted">
            Auditflow asks
          </span>
        </div>
        <p className="text-[12px] leading-snug text-hourglass-body">
          &ldquo;You mentioned the Monday reconciliation takes a full day.
          Roughly how many mismatches show up each week?&rdquo;
        </p>
      </div>

      {/* Floating "cross-team link" — bottom left */}
      <div className="absolute -bottom-4 -left-4 hidden items-center gap-1.5 rounded-pill border border-hourglass-border bg-white px-2.5 py-1.5 shadow-card md:inline-flex">
        <Network className="h-3 w-3 text-hourglass-green" strokeWidth={2.4} />
        <span className="text-[10px] font-medium uppercase tracking-wider text-hourglass-muted">
          3 cross-team patterns
        </span>
        <Check className="h-3 w-3 text-hourglass-green" strokeWidth={2.6} />
      </div>
    </div>
  );
}
