import Link from 'next/link';
import {
  Building2,
  MessageCircle,
  Network,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ProgressBar } from '@/components/ui/ProgressBar';

const TEAM_AVATARS = [
  { initials: 'MR', tone: 'bg-hourglass-green text-white' },
  { initials: 'JC', tone: 'bg-amber-100 text-amber-800' },
  { initials: 'AP', tone: 'bg-purple-100 text-purple-800' },
  { initials: 'SL', tone: 'bg-blue-100 text-blue-800' },
];

const REPORT_STATS = [
  { value: '67', unit: 'hrs/wk saved', tone: 'text-hourglass-green' },
  { value: '$178K', unit: '/yr ROI', tone: 'text-hourglass-black' },
  { value: '10', unit: 'workflows', tone: 'text-hourglass-black' },
];

export function DemoPreview() {
  return (
    <section
      id="demo"
      className="relative scroll-mt-[80px] pb-section-lg pt-12 md:pt-16"
    >
      <div className="container-content">
        <div className="max-w-3xl">
          <p className="eyebrow">See it in action</p>
          <h2 className="mt-5 text-display-lg text-balance text-hourglass-black">
            Don&apos;t take our word for it. Try it.
          </h2>
          <p className="mt-6 max-w-prose text-lg leading-relaxed text-hourglass-body text-pretty">
            Pre-loaded with a sample company and team. See the full audit flow
            in action.
          </p>
        </div>

        {/* Stylised mockup */}
        <div className="relative mt-16">
          {/* Soft green wash behind */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 -z-10 mx-auto h-full w-[110%] -translate-x-[5%] rounded-[40px] opacity-70 blur-3xl"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(61, 155, 127, 0.12) 0%, transparent 60%)',
            }}
          />

          <div className="relative mx-auto max-w-4xl">
            {/* Outer browser-frame style wrapper */}
            <div className="relative rounded-[20px] border border-hourglass-border bg-white/80 shadow-card-hover backdrop-blur-sm">
              {/* Faux titlebar */}
              <div className="flex items-center justify-between border-b border-hourglass-border-soft px-5 py-3">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-hourglass-border" />
                  <span className="h-2.5 w-2.5 rounded-full bg-hourglass-border" />
                  <span className="h-2.5 w-2.5 rounded-full bg-hourglass-border" />
                </div>
                <div className="hidden items-center gap-1.5 rounded-pill bg-hourglass-bg px-3 py-1 font-mono text-[11px] text-hourglass-muted sm:flex">
                  <span className="h-1.5 w-1.5 rounded-full bg-hourglass-green animate-pulse-soft" />
                  auditflow.app/demo
                </div>
                <span className="font-mono text-[11px] uppercase tracking-wider text-hourglass-muted">
                  Live
                </span>
              </div>

              {/* Stack of cards */}
              <div className="relative space-y-4 p-5 sm:p-7">
                {/* Dashboard card */}
                <div
                  className="relative rounded-card border border-hourglass-border bg-white p-5 shadow-card sm:p-6"
                  style={{ transform: 'rotate(-0.3deg)' }}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-hourglass-green-light text-hourglass-green">
                        <Building2 className="h-5 w-5" strokeWidth={1.8} />
                      </span>
                      <div>
                        <p className="text-[11px] uppercase tracking-wider text-hourglass-muted">
                          Active audit
                        </p>
                        <p className="font-serif text-[20px] leading-tight text-hourglass-black">
                          Freshly Pressed
                        </p>
                      </div>
                    </div>
                    <span className="hidden items-center gap-1.5 rounded-pill border border-hourglass-green/20 bg-hourglass-green-light px-2.5 py-1 text-[11px] font-medium text-hourglass-green sm:inline-flex">
                      <span className="h-1.5 w-1.5 rounded-full bg-hourglass-green animate-pulse-soft" />
                      Interviewing
                    </span>
                  </div>

                  <div className="mt-5">
                    <div className="mb-2 flex items-center justify-between text-[12px]">
                      <span className="text-hourglass-body">
                        Interviews in progress
                      </span>
                      <span className="font-mono tabular-nums text-hourglass-black">
                        3 / 4
                      </span>
                    </div>
                    <ProgressBar value={75} tone="green" size="sm" />
                  </div>

                  <div className="mt-5 flex items-center justify-between">
                    <div className="flex -space-x-2">
                      {TEAM_AVATARS.map((avatar, i) => (
                        <span
                          key={i}
                          className={`flex h-8 w-8 items-center justify-center rounded-full border-2 border-white text-[11px] font-medium ${avatar.tone}`}
                        >
                          {avatar.initials}
                        </span>
                      ))}
                    </div>
                    <span className="font-mono text-[11px] uppercase tracking-wider text-hourglass-muted">
                      4 team members
                    </span>
                  </div>
                </div>

                {/* Chat card */}
                <div
                  className="relative ml-2 mr-1 rounded-card border border-hourglass-border bg-white p-5 shadow-card sm:ml-6 sm:p-6"
                  style={{ transform: 'rotate(0.4deg)' }}
                >
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] uppercase tracking-wider text-hourglass-muted">
                      Interview, in progress
                    </p>
                    <span className="font-mono text-[11px] text-hourglass-muted">
                      Maria, Operations
                    </span>
                  </div>

                  <div className="mt-4 space-y-3">
                    <div className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-hourglass-green-light text-hourglass-green">
                        <Sparkles className="h-3.5 w-3.5" strokeWidth={2} />
                      </span>
                      <div className="max-w-md rounded-2xl rounded-tl-md bg-hourglass-bg px-4 py-2.5 text-[13.5px] leading-relaxed text-hourglass-body">
                        Walk me through what your Monday morning looks like.
                        What are the first three tasks you usually pick up?
                      </div>
                    </div>
                    <div className="flex items-start justify-end gap-2.5">
                      <div className="max-w-md rounded-2xl rounded-tr-md bg-hourglass-green px-4 py-2.5 text-[13.5px] leading-relaxed text-white">
                        I pull yesterday&apos;s order list, reconcile it
                        against Shopify, then send the cut sheet to the
                        kitchen by 7am.
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 pl-9 pt-1">
                      <span className="typing-dot" />
                      <span className="typing-dot" />
                      <span className="typing-dot" />
                      <span className="font-mono text-[11px] text-hourglass-muted">
                        agent thinking
                      </span>
                    </div>
                  </div>
                </div>

                {/* Report card */}
                <div
                  className="relative rounded-card border border-hourglass-green/20 bg-hourglass-green-light p-5 shadow-card sm:p-6"
                  style={{ transform: 'rotate(-0.5deg)' }}
                >
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] uppercase tracking-wider text-hourglass-green">
                      Live audit summary
                    </p>
                    <span className="font-mono text-[11px] uppercase tracking-wider text-hourglass-muted">
                      Updating
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-3 sm:gap-6">
                    {REPORT_STATS.map((stat) => (
                      <div
                        key={stat.unit}
                        className="rounded-xl bg-white/70 px-3 py-3 backdrop-blur-sm sm:px-4 sm:py-4"
                      >
                        <p
                          className={`font-mono text-2xl font-medium leading-none tabular-nums sm:text-3xl ${stat.tone}`}
                        >
                          {stat.value}
                        </p>
                        <p className="mt-2 text-[11px] uppercase tracking-wider text-hourglass-muted">
                          {stat.unit}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Decorative shadow base */}
            <div
              aria-hidden
              className="mx-auto mt-2 h-6 w-[88%] rounded-[40px] opacity-40 blur-2xl"
              style={{
                background:
                  'linear-gradient(to bottom, rgba(26, 26, 26, 0.18), transparent)',
              }}
            />
          </div>
        </div>

        {/* CTA + what's inside */}
        <div className="mt-14 flex flex-col items-center gap-6">
          {/* Quick "what you'll see" preview */}
          <ul className="flex flex-wrap items-center justify-center gap-x-5 gap-y-3 text-[13px] text-hourglass-body">
            <li className="inline-flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-hourglass-green-light text-hourglass-green">
                <MessageCircle className="h-3 w-3" strokeWidth={2.4} />
              </span>
              Real interview transcripts
            </li>
            <span aria-hidden className="h-1 w-1 rounded-full bg-hourglass-border" />
            <li className="inline-flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-hourglass-green-light text-hourglass-green">
                <Network className="h-3 w-3" strokeWidth={2.4} />
              </span>
              Cross-team patterns
            </li>
            <span aria-hidden className="h-1 w-1 rounded-full bg-hourglass-border" />
            <li className="inline-flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-hourglass-green-light text-hourglass-green">
                <TrendingUp className="h-3 w-3" strokeWidth={2.4} />
              </span>
              Generated audit report
            </li>
          </ul>

          <Link href="/demo">
            <Button size="lg" showArrow>
              Launch the Demo
            </Button>
          </Link>
          <p className="font-mono text-[11px] uppercase tracking-wider text-hourglass-muted">
            No signup · Pre-loaded sample company · Live in seconds
          </p>
        </div>
      </div>
    </section>
  );
}
