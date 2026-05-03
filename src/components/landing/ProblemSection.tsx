import { Check, X, ArrowRight, Clock, Zap } from 'lucide-react';
import { Card } from '@/components/ui/Card';

const MANUAL_AUDIT = [
  'Schedule three to five interviews across busy calendars',
  'Spend 30 minutes per person asking the same questions',
  'Manually transcribe and tag responses',
  'Cross-reference answers to find patterns',
  'Write a 20-page report from scratch',
  'Total: two to four weeks of billable consultant time',
];

const AUDITFLOW_AUDIT = [
  'Team members chat with the agent on their own time',
  'AI asks intelligent follow-up questions automatically',
  'Patterns detected across interviews in real-time',
  'Workflows mapped and scored autonomously',
  'Professional report generated instantly',
  'Total: hours, not weeks',
];

export function ProblemSection() {
  return (
    <section
      id="problem"
      className="scroll-mt-[80px] pb-section pt-12 md:pt-16"
    >
      <div className="container-content">
        <div className="max-w-3xl">
          <p className="eyebrow">The Problem</p>
          <h2 className="mt-5 text-display-lg text-balance text-hourglass-black">
            Every AI audit starts the same way. Manually.
          </h2>
          <p className="mt-6 max-w-prose text-lg leading-relaxed text-hourglass-body text-pretty">
            Consultants spend weeks gathering information that an agent can
            collect in an afternoon. Calendars, transcripts, sticky notes,
            spreadsheets. Most of the work is logistics, not insight.
          </p>
        </div>

        <div className="relative mt-14 grid gap-6 md:grid-cols-2 md:gap-7">
          {/* "→" connector — only on desktop, sits between the two cards */}
          <div
            aria-hidden
            className="pointer-events-none absolute left-1/2 top-1/2 z-10 hidden -translate-x-1/2 -translate-y-1/2 md:block"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-hourglass-border bg-white shadow-card">
              <ArrowRight
                className="h-5 w-5 text-hourglass-green"
                strokeWidth={2.2}
              />
            </div>
          </div>

          {/* Manual */}
          <Card
            tone="default"
            className="group/card p-7 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-card-hover md:p-8"
          >
            <div className="flex items-center justify-between">
              <p className="text-eyebrow uppercase text-hourglass-muted">
                The Manual Audit
              </p>
              <span className="inline-flex items-center gap-1.5 rounded-pill border border-hourglass-border-soft bg-gray-50 px-2.5 py-1 font-mono text-[11px] font-medium uppercase tracking-wider text-hourglass-muted">
                <Clock className="h-3 w-3" strokeWidth={2.4} />
                2-4 weeks
              </span>
            </div>
            <ul className="mt-7 space-y-4">
              {MANUAL_AUDIT.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-3 text-[15px] leading-relaxed text-hourglass-body"
                >
                  <span className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-500">
                    <X className="h-3 w-3" strokeWidth={2.4} />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </Card>

          {/* AuditFlow */}
          <Card
            tone="green"
            className="group/card relative overflow-hidden p-7 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-card-hover md:p-8"
          >
            <div
              aria-hidden
              className="pointer-events-none absolute -right-16 -top-24 h-56 w-56 rounded-full opacity-50 blur-3xl"
              style={{
                background:
                  'radial-gradient(circle, rgba(61, 155, 127, 0.25) 0%, transparent 70%)',
              }}
            />
            <div className="relative flex items-center justify-between">
              <p className="text-eyebrow uppercase text-hourglass-green">
                The AuditFlow Audit
              </p>
              <span className="inline-flex items-center gap-1.5 rounded-pill border border-hourglass-green/25 bg-white px-2.5 py-1 font-mono text-[11px] font-medium uppercase tracking-wider text-hourglass-green">
                <Zap className="h-3 w-3" strokeWidth={2.4} />
                Hours
              </span>
            </div>
            <ul className="relative mt-7 space-y-4">
              {AUDITFLOW_AUDIT.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-3 text-[15px] leading-relaxed text-hourglass-black/85"
                >
                  <span className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-hourglass-green text-white">
                    <Check className="h-3 w-3" strokeWidth={2.6} />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        {/* Comparison summary — the punchline */}
        <div className="mt-10 flex flex-wrap items-center justify-center gap-3 text-[14px] md:gap-5">
          <span className="inline-flex items-center gap-2 text-hourglass-muted">
            <Clock className="h-3.5 w-3.5" strokeWidth={2.2} />
            <span className="font-mono">2-4 weeks of consultant time</span>
          </span>
          <ArrowRight
            className="h-3.5 w-3.5 text-hourglass-green/60"
            strokeWidth={2.4}
          />
          <span className="inline-flex items-center gap-2 text-hourglass-black">
            <Zap
              className="h-3.5 w-3.5 text-hourglass-green"
              strokeWidth={2.4}
            />
            <span className="font-mono">a single afternoon</span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-pill border border-hourglass-green/25 bg-hourglass-green-light px-3 py-1 text-[12.5px] font-semibold text-hourglass-green">
            <span className="font-mono tabular-nums">~95%</span>
            <span className="uppercase tracking-wider">time saved</span>
          </span>
        </div>
      </div>
    </section>
  );
}
