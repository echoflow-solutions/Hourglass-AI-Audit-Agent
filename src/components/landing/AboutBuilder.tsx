import Image from 'next/image';
import {
  ArrowUpRight,
  Award,
  BadgeCheck,
  Clock,
  GraduationCap,
  MapPin,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';

interface Credential {
  icon: LucideIcon;
  text: string;
  highlight?: string;
}

const CREDENTIALS: Credential[] = [
  { icon: Sparkles, text: 'AI products shipped', highlight: '13+' },
  { icon: BadgeCheck, text: 'accuracy on CareScribe AI', highlight: '94%' },
  { icon: Clock, text: 'documentation time reduction', highlight: '60%' },
  { icon: GraduationCap, text: 'Master of IT, AI specialisation' },
  { icon: Award, text: 'ACS professional accreditations', highlight: '9' },
];

const LINKS = [
  { label: 'bernardadjei.com', href: 'https://bernardadjei.com' },
  { label: 'echoflowlabs.dev', href: 'https://echoflowlabs.dev' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/bernardadjei-yeboah/' },
];

export function AboutBuilder() {
  return (
    <section
      id="built-by"
      className="scroll-mt-[80px] pb-section-lg pt-12 md:pt-16"
    >
      <div className="container-content">
        <p className="eyebrow">Built by</p>

        <div className="mt-8 grid gap-10 md:grid-cols-12 md:gap-12 lg:gap-16">
          {/* LEFT — portrait + identity caption */}
          <div className="md:col-span-5 lg:col-span-4">
            <div className="relative">
              {/* Soft green ambient glow behind portrait */}
              <div
                aria-hidden
                className="pointer-events-none absolute -inset-4 -z-10 rounded-[28px] opacity-70 blur-2xl"
                style={{
                  background:
                    'radial-gradient(50% 50% at 50% 50%, rgba(61, 155, 127, 0.18) 0%, transparent 70%)',
                }}
              />

              {/* Portrait frame */}
              <div className="relative aspect-[4/5] overflow-hidden rounded-[20px] border border-hourglass-border-soft bg-hourglass-bg shadow-card-hover">
                <Image
                  src="/bernard-portrait.png"
                  alt="Bernard Adjei-Yeboah, builder of AuditFlow"
                  fill
                  sizes="(max-width: 768px) 100vw, (max-width: 1024px) 42vw, 33vw"
                  className="object-cover object-[60%_30%]"
                  priority={false}
                />

                {/* Bottom gradient + caption overlay */}
                <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/55 via-black/15 to-transparent" />
                <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-3 text-white">
                  <div className="leading-tight">
                    <p className="text-[10px] uppercase tracking-[0.18em] text-white/75">
                      Builder
                    </p>
                    <p className="font-display text-[18px] font-semibold tracking-tight">
                      Bernard Adjei-Yeboah
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-pill bg-white/15 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-white backdrop-blur-md">
                    <MapPin className="h-3 w-3" strokeWidth={2.4} />
                    Sydney, AU
                  </span>
                </div>
              </div>

              {/* Tiny pulse pip in the top-right corner — "live builder" */}
              <span
                aria-hidden
                className="absolute -right-1.5 -top-1.5 flex h-3.5 w-3.5"
              >
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-hourglass-green opacity-50" />
                <span className="relative inline-flex h-3.5 w-3.5 rounded-full bg-hourglass-green ring-2 ring-white" />
              </span>
            </div>
          </div>

          {/* MIDDLE — bio + links + CTA */}
          <div className="md:col-span-7 lg:col-span-5">
            <h3 className="text-display-md text-balance text-hourglass-black">
              Bernard Adjei-Yeboah
            </h3>
            <p className="mt-5 max-w-prose text-[16px] leading-relaxed text-hourglass-body text-pretty">
              Full-Stack Software Engineer and AI Solutions Architect. Founder
              of EchoFlow Labs, Sydney.
            </p>
            <p className="mt-4 max-w-prose font-serif text-[19px] italic leading-relaxed text-hourglass-body text-pretty">
              I build things that shouldn&apos;t be possible yet, and I do it
              overnight.
            </p>

            <ul className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-3">
              {LINKS.map((link, i) => (
                <li key={link.label} className="flex items-center gap-3">
                  <a
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex items-center gap-1 text-[14px] text-hourglass-black hover:text-hourglass-green transition-colors duration-200"
                  >
                    <span className="border-b border-hourglass-border-soft pb-0.5 group-hover:border-hourglass-green/40">
                      {link.label}
                    </span>
                    <ArrowUpRight
                      className="h-3.5 w-3.5 opacity-70 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      strokeWidth={2}
                    />
                  </a>
                  {i < LINKS.length - 1 && (
                    <span
                      aria-hidden
                      className="h-1 w-1 rounded-full bg-hourglass-border"
                    />
                  )}
                </li>
              ))}
            </ul>

            {/* Soft CTA strip */}
            <div className="mt-8 inline-flex max-w-prose items-start gap-3 rounded-card border border-hourglass-border-soft bg-white/60 p-4">
              <span className="mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-md bg-hourglass-green-light text-hourglass-green">
                <Sparkles className="h-3.5 w-3.5" strokeWidth={2.2} />
              </span>
              <p className="text-[13.5px] leading-relaxed text-hourglass-body">
                <span className="font-medium text-hourglass-black">
                  Open to building agents like this for your team.
                </span>{' '}
                Reach out via any link above to start a conversation.
              </p>
            </div>
          </div>

          {/* RIGHT — track record card */}
          <div className="md:col-span-12 lg:col-span-3">
            <Card tone="subtle" className="p-6 md:p-7">
              <div className="flex items-center justify-between">
                <p className="text-eyebrow uppercase text-hourglass-muted">
                  Track record
                </p>
                <span className="font-mono text-[10px] uppercase tracking-wider text-hourglass-muted/80">
                  4yr
                </span>
              </div>
              <ul className="mt-4 divide-y divide-hourglass-border-soft">
                {CREDENTIALS.map((credential) => {
                  const Icon = credential.icon;
                  return (
                    <li
                      key={credential.text}
                      className="group/cred flex items-center gap-3 py-3.5 first:pt-0 last:pb-0 transition-colors duration-200"
                    >
                      <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-white text-hourglass-green border border-hourglass-border-soft transition-all duration-300 group-hover/cred:bg-hourglass-green group-hover/cred:text-white group-hover/cred:border-hourglass-green">
                        <Icon className="h-3.5 w-3.5" strokeWidth={1.8} />
                      </span>
                      <p className="text-[13.5px] leading-snug text-hourglass-body">
                        {credential.highlight && (
                          <span className="mr-1.5 font-mono font-medium tabular-nums text-hourglass-black">
                            {credential.highlight}
                          </span>
                        )}
                        {credential.text}
                      </p>
                    </li>
                  );
                })}
              </ul>
            </Card>
          </div>
        </div>
      </div>
    </section>
  );
}
