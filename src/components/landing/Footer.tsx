import Link from 'next/link';
import { Hourglass, Info, Sparkles } from 'lucide-react';

const LINKS = [
  { label: 'GitHub', href: 'https://github.com/echoflow-solutions/Hourglass-AI-Audit-Agent' },
  { label: 'How it works', href: '#how-it-works' },
  { label: 'Audits', href: '/audits' },
  { label: 'Try the demo', href: '/demo' },
  { label: 'Hourglass AI', href: 'https://thehourglass.ai' },
];

const TECH = ['Next.js 16', 'Claude Opus 4.7', 'Supabase', 'Tailwind', 'Vercel'];

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-hourglass-border-soft pt-14 pb-10">
      <div className="container-content">
        <div className="flex flex-col gap-10 md:flex-row md:items-start md:justify-between">
          {/* Left: wordmark + tagline */}
          <div className="max-w-md">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-hourglass-green-light text-hourglass-green">
                <Hourglass className="h-4 w-4" strokeWidth={2.2} />
              </span>
              <span className="font-serif text-[22px] leading-none tracking-tight text-hourglass-black">
                AuditFlow
              </span>
            </Link>
            <p className="mt-4 text-[14px] leading-relaxed text-hourglass-muted">
              Built for the Hourglass AI Agent Challenge. Closing 10 May 2026.
            </p>
          </div>

          {/* Right: links */}
          <nav>
            <p className="mb-3 text-eyebrow uppercase text-hourglass-muted">
              Explore
            </p>
            <ul className="flex flex-wrap items-center gap-x-6 gap-y-3">
              {LINKS.map((link) => {
                const isExternal = link.href.startsWith('http');
                const isAnchor = link.href.startsWith('#');
                if (isExternal) {
                  return (
                    <li key={link.label}>
                      <a
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[14px] text-hourglass-body hover:text-hourglass-black transition-colors duration-150"
                      >
                        {link.label}
                      </a>
                    </li>
                  );
                }
                if (isAnchor) {
                  return (
                    <li key={link.label}>
                      <a
                        href={link.href}
                        className="text-[14px] text-hourglass-body hover:text-hourglass-black transition-colors duration-150"
                      >
                        {link.label}
                      </a>
                    </li>
                  );
                }
                return (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-[14px] text-hourglass-body hover:text-hourglass-black transition-colors duration-150"
                    >
                      {link.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>

        {/* Tech stack row */}
        <div className="mt-12 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-hourglass-border-soft pt-6">
          <span className="text-eyebrow uppercase text-hourglass-muted">
            Built with
          </span>
          <ul className="flex flex-wrap items-center gap-x-2 gap-y-2">
            {TECH.map((tech, i) => (
              <li key={tech} className="flex items-center gap-2">
                <span className="font-mono text-[11.5px] tracking-tight text-hourglass-body">
                  {tech}
                </span>
                {i < TECH.length - 1 && (
                  <span
                    aria-hidden
                    className="h-1 w-1 rounded-full bg-hourglass-border"
                  />
                )}
              </li>
            ))}
          </ul>
        </div>

        {/* Comprehensive disclaimer block */}
        <div className="mt-8 rounded-card border border-hourglass-border-soft bg-white/60 p-6 md:p-7">
          <div className="grid gap-6 md:grid-cols-2 md:gap-10">
            {/* About this project */}
            <div>
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-md bg-hourglass-green-light text-hourglass-green">
                  <Info className="h-3.5 w-3.5" strokeWidth={2.2} />
                </span>
                <p className="text-eyebrow uppercase text-hourglass-muted">
                  About this project
                </p>
              </div>
              <div className="mt-4 space-y-3 text-[13px] leading-relaxed text-hourglass-muted">
                <p>
                  <span className="font-medium text-hourglass-black">
                    AuditFlow is an independent submission to the Hourglass AI
                    Agent Challenge.
                  </span>{' '}
                  It is not affiliated with, endorsed by, owned by, or
                  operated as part of Hourglass AI. References to Hourglass
                  AI&rsquo;s services, methodology, and brand are made for the
                  context of the challenge only.
                </p>
                <p>
                  The &ldquo;Freshly Pressed&rdquo; company, team members,
                  interview transcripts, workflows, patterns, and ROI figures
                  shown throughout the demo are entirely fictional. They were
                  created to illustrate what the agent does end-to-end. The
                  hero stat block (4 team members interviewed, 10 workflows
                  mapped, 67 hrs/wk automation potential) refers to this
                  seeded demo audit. The &ldquo;13+ AI products shipped&rdquo;
                  stat refers to the builder&rsquo;s prior track record
                  outside this project.
                </p>
              </div>
            </div>

            {/* How it was built */}
            <div>
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-md bg-hourglass-green-light text-hourglass-green">
                  <Sparkles className="h-3.5 w-3.5" strokeWidth={2.2} />
                </span>
                <p className="text-eyebrow uppercase text-hourglass-muted">
                  How it was built
                </p>
              </div>
              <div className="mt-4 space-y-3 text-[13px] leading-relaxed text-hourglass-muted">
                <p>
                  <span className="font-medium text-hourglass-black">
                    This entire codebase was built exclusively with Claude
                    Code using Claude Opus 4.7 at maximum thinking level.
                  </span>{' '}
                  Not a single line of code was written by hand. Every file,
                  every component, every API route, every agent system
                  prompt, and every design decision were generated end-to-end
                  through agentic collaboration.
                </p>
                <p>
                  The build was directed by Bernard Adjei-Yeboah through
                  prompts, screenshots, and iterative feedback over the build
                  window. The AI handled the rest: architecture, scaffolding,
                  database schema, UI components, the interview engine, the
                  pattern analyser, the report generator, and the copy you
                  are reading right now.
                </p>
                <p className="font-medium text-hourglass-black">
                  AuditFlow audits team workflows. AuditFlow itself was built
                  by an agent. That is the thesis.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-8 flex flex-col gap-3 border-t border-hourglass-border-soft pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-mono text-[12px] tabular-nums text-hourglass-muted">
            &copy; {year} AuditFlow
          </p>
          <p className="flex items-center gap-2.5 text-[12px] text-hourglass-muted">
            <span>Built by Bernard Adjei-Yeboah</span>
            <span
              aria-hidden
              className="h-1.5 w-1.5 rounded-full bg-hourglass-green"
            />
            <span className="font-mono uppercase tracking-wider">
              Sydney, AU
            </span>
          </p>
        </div>
      </div>
    </footer>
  );
}
