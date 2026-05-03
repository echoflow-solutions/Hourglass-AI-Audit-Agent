import {
  ArrowRight,
  FileText,
  MessageCircle,
  Network,
  type LucideIcon,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';

interface Step {
  numeral: string;
  title: string;
  description: string;
  icon: LucideIcon;
  iconLabel: string;
  inputLabel: string;
  outputs: string[];
}

const STEPS: Step[] = [
  {
    numeral: '01',
    title: 'Interview',
    description:
      'The agent conducts natural, intelligent conversations with each team member. It asks about daily tasks, tools, pain points, and manual processes. It follows up on interesting answers. Team members chat on their own schedule.',
    icon: MessageCircle,
    iconLabel: 'Conversational',
    inputLabel: 'Team list',
    outputs: ['8-12 exchanges per person', '8 core topics covered', 'Live extracted data'],
  },
  {
    numeral: '02',
    title: 'Analyse',
    description:
      'As interviews complete, the agent cross-references responses. It identifies shared pain points, duplicate efforts, data handoffs between people, and tool gaps. Patterns that a human interviewer might miss across separate conversations.',
    icon: Network,
    iconLabel: 'Cross-team',
    inputLabel: 'Transcripts',
    outputs: ['5 pattern types', 'Workflow extraction', '0 to 10 automation scores'],
  },
  {
    numeral: '03',
    title: 'Report',
    description:
      'A comprehensive automation audit report: executive summary, workflow maps, automation scores, ROI estimates, and a phased implementation roadmap. Ready to present to leadership.',
    icon: FileText,
    iconLabel: 'Investor-ready',
    inputLabel: 'Patterns + scores',
    outputs: ['9 report sections', '3-phase roadmap', 'AUD ROI estimates'],
  },
];

export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="scroll-mt-[80px] pb-section-lg pt-12 md:pt-16"
    >
      <div className="container-content">
        <div className="max-w-3xl">
          <p className="eyebrow">How it Works</p>
          <h2 className="mt-5 text-display-lg text-balance text-hourglass-black">
            Three steps. Zero consultants.
          </h2>
          <p className="mt-6 max-w-prose text-lg leading-relaxed text-hourglass-body text-pretty">
            From cold start to a finished automation roadmap, the agent runs the
            full process end to end. You set the company, it does the rest.
          </p>
        </div>

        <div className="relative mt-14 grid gap-6 md:grid-cols-3">
          {/* Flow connectors between cards (desktop only) */}
          <FlowConnector position="left" />
          <FlowConnector position="right" />

          {STEPS.map((step, idx) => {
            const Icon = step.icon;
            return (
              <Card
                key={step.numeral}
                tone="default"
                interactive
                className="group relative flex h-full flex-col p-8"
              >
                {/* Top row — numeral + input pill */}
                <div className="flex items-start justify-between">
                  <span className="font-mono text-5xl font-medium leading-none text-hourglass-green/40 transition-colors duration-300 group-hover:text-hourglass-green/70">
                    {step.numeral}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-pill border border-hourglass-border-soft bg-white px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.12em] text-hourglass-muted">
                    {idx === 0 ? 'Input' : 'In'}: {step.inputLabel}
                  </span>
                </div>

                <h3 className="mt-7 text-3xl font-normal text-hourglass-black">
                  {step.title}
                </h3>
                <p className="mt-4 flex-1 text-[15px] leading-relaxed text-hourglass-body text-pretty">
                  {step.description}
                </p>

                {/* Outputs — concrete deliverables */}
                <ul className="mt-7 space-y-1.5">
                  {step.outputs.map((out) => (
                    <li
                      key={out}
                      className="flex items-center gap-2 text-[12px] text-hourglass-body"
                    >
                      <span className="h-1 w-1 rounded-full bg-hourglass-green" />
                      <span className="font-mono tabular-nums tracking-tight">
                        {out}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="mt-7 flex items-center gap-2 border-t border-hourglass-border-soft pt-5 text-[12px] uppercase tracking-wider text-hourglass-muted">
                  <Icon
                    className="h-4 w-4 text-hourglass-green"
                    strokeWidth={2}
                  />
                  <span>{step.iconLabel}</span>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/**
 * Tiny rounded chevron sitting in the gap between cards on desktop.
 * Two of them so the eye reads "01 → 02 → 03".
 */
function FlowConnector({ position }: { position: 'left' | 'right' }) {
  // 1/3 of the width minus half the chevron width, then the gap. Approximate
  // with calc so it lines up with the gap between two grid cells.
  const styleLeft =
    position === 'left'
      ? { left: 'calc(33.333% - 14px)' }
      : { left: 'calc(66.667% - 14px)' };
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute top-1/2 z-10 hidden -translate-y-1/2 md:block"
      style={styleLeft}
    >
      <div className="flex h-7 w-7 items-center justify-center rounded-full border border-hourglass-border bg-white shadow-sm">
        <ArrowRight
          className="h-3.5 w-3.5 text-hourglass-green"
          strokeWidth={2.4}
        />
      </div>
    </div>
  );
}
