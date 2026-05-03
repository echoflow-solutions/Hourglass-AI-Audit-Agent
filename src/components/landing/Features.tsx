import {
  Gauge,
  LineChart,
  ListChecks,
  Network,
  Sparkles,
  Workflow,
  type LucideIcon,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';

interface Feature {
  title: string;
  description: string;
  icon: LucideIcon;
  /** Concrete metric / output proving the capability is real, not vapor. */
  metric: string;
  /** Tag describing the category of work the capability does. */
  tag: string;
}

const FEATURES: Feature[] = [
  {
    title: 'Adaptive Interviewing',
    description:
      "No rigid scripts. The agent tailors follow-up questions based on each person's role and responses.",
    icon: Sparkles,
    metric: '8 core topics · adapts per role',
    tag: 'Interview',
  },
  {
    title: 'Cross-Team Pattern Detection',
    description:
      'Connects dots across separate interviews. If three people mention the same bottleneck from different angles, it surfaces it.',
    icon: Network,
    metric: '5 pattern types',
    tag: 'Analysis',
  },
  {
    title: 'Workflow Mapping',
    description:
      'Automatically extracts structured workflow data: steps, tools, people, frequency, time estimates.',
    icon: Workflow,
    metric: 'Tools · steps · time · handoffs',
    tag: 'Extraction',
  },
  {
    title: 'Automation Scoring',
    description:
      'Each workflow scored 0 to 10 on automation potential, considering repetitiveness, data structure, API availability, and ROI.',
    icon: Gauge,
    metric: '6 weighted factors · 0 to 10',
    tag: 'Scoring',
  },
  {
    title: 'ROI Estimation',
    description:
      'Converts hours saved into dollar estimates based on team size and industry benchmarks.',
    icon: LineChart,
    metric: 'AUD benchmarks · annual + payback',
    tag: 'Financial',
  },
  {
    title: 'Implementation Roadmap',
    description:
      'Prioritised phases: quick wins first, then moderate efforts, then complex transformations.',
    icon: ListChecks,
    metric: '3 phases · sequenced by ROI',
    tag: 'Output',
  },
];

export function Features() {
  return (
    <section
      id="capabilities"
      className="scroll-mt-[80px] pb-section-lg pt-12 md:pt-16"
    >
      <div className="container-content">
        <div className="max-w-3xl">
          <p className="eyebrow">Capabilities</p>
          <h2 className="mt-5 text-display-lg text-balance text-hourglass-black">
            Built to think like a consultant. Move like software.
          </h2>
          <p className="mt-6 max-w-prose text-lg leading-relaxed text-hourglass-body text-pretty">
            Every capability you would expect from a senior automation
            consultant, packaged into an agent that works while you sleep.
          </p>
        </div>

        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <Card
                key={feature.title}
                tone="default"
                interactive
                className="group relative flex h-full flex-col overflow-hidden p-7"
              >
                {/* Soft hover wash — green diagonal */}
                <div
                  aria-hidden
                  className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full opacity-0 blur-3xl transition-opacity duration-500 group-hover:opacity-60"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(61, 155, 127, 0.30) 0%, transparent 70%)',
                  }}
                />

                {/* Top row: icon + tag */}
                <div className="relative flex items-start justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-hourglass-green-light text-hourglass-green transition-all duration-300 group-hover:bg-hourglass-green group-hover:text-white group-hover:shadow-[0_6px_14px_-4px_rgba(61,155,127,0.45)]">
                    <Icon className="h-5 w-5" strokeWidth={1.8} />
                  </span>
                  <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-hourglass-muted/80">
                    {feature.tag}
                  </span>
                </div>

                <h3 className="relative mt-6 text-[22px] leading-snug text-hourglass-black">
                  {feature.title}
                </h3>
                <p className="relative mt-3 flex-1 text-[14.5px] leading-relaxed text-hourglass-body text-pretty">
                  {feature.description}
                </p>

                {/* Bottom data strip — concrete output proving the capability */}
                <div className="relative mt-5 flex items-center gap-2 border-t border-hourglass-border-soft pt-4 font-mono text-[11.5px] tracking-tight text-hourglass-muted">
                  <span className="h-1 w-1 rounded-full bg-hourglass-green" />
                  <span className="tabular-nums">{feature.metric}</span>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}
