'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowLeft, Hourglass } from 'lucide-react';
import { Badge, type BadgeTone } from '@/components/ui/Badge';
import { cn } from '@/lib/utils';
import type { AuditStatus } from '@/types';

export interface AuditNavProps {
  auditId: string;
  companyName: string;
  status: AuditStatus;
  currentSection?: 'dashboard' | 'report';
}

const STATUS_LABEL: Record<AuditStatus, string> = {
  setup: 'Setup',
  interviewing: 'Interviewing',
  analyzing: 'Analysing',
  complete: 'Complete',
};

const STATUS_TONE: Record<AuditStatus, BadgeTone> = {
  setup: 'gray',
  interviewing: 'amber',
  analyzing: 'purple',
  complete: 'green',
};

export function AuditNav({
  auditId,
  companyName,
  status,
  currentSection = 'dashboard',
}: AuditNavProps) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 8);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const tabs: Array<{ key: 'dashboard' | 'report'; label: string; href: string }> = [
    { key: 'dashboard', label: 'Dashboard', href: `/audit/${auditId}` },
    { key: 'report', label: 'Report', href: `/audit/${auditId}/report` },
  ];

  return (
    <header
      className={cn(
        'sticky top-0 inset-x-0 z-40 transition-all duration-300',
        scrolled
          ? 'bg-white/80 backdrop-blur-xl border-b border-hourglass-border/60'
          : 'bg-white/60 backdrop-blur-md border-b border-hourglass-border-soft'
      )}
    >
      <div className="container-content flex h-16 items-center justify-between gap-4 md:h-[72px]">
        <div className="flex items-center gap-2.5 min-w-0">
          <Link
            href="/"
            className="group flex items-center gap-2.5 shrink-0"
            aria-label="AuditFlow home"
          >
            <span
              className={cn(
                'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-all duration-300',
                'bg-hourglass-green-light text-hourglass-green',
                'group-hover:bg-hourglass-green group-hover:text-white'
              )}
            >
              <Hourglass className="h-4 w-4" strokeWidth={2.2} />
            </span>
            <span className="font-serif text-[20px] leading-[1.2] tracking-tight text-hourglass-black">
              AuditFlow
            </span>
          </Link>
          <span className="hidden sm:inline-flex items-center gap-2 min-w-0">
            <span className="text-hourglass-border text-[14px] leading-[1.2]">/</span>
            <Link
              href="/audits"
              className="text-[13.5px] leading-[1.2] font-medium text-hourglass-body transition-colors hover:text-hourglass-green"
            >
              Audits
            </Link>
            <span className="text-hourglass-border text-[14px] leading-[1.2]">/</span>
            <span className="truncate text-[14px] text-hourglass-black leading-[1.2] font-semibold">
              {companyName}
            </span>
          </span>
        </div>

        <div className="flex items-center gap-2 md:gap-3">
          {/* Quick "All audits" link — visible on every audit page */}
          <Link
            href="/audits"
            className="hidden md:inline-flex items-center gap-1.5 rounded-pill border border-hourglass-border-soft bg-white px-3 py-1.5 text-[12.5px] font-medium text-hourglass-body transition-all duration-150 hover:border-hourglass-green/30 hover:bg-hourglass-green-light/30 hover:text-hourglass-green"
          >
            <ArrowLeft className="h-3 w-3" strokeWidth={2.4} />
            All audits
          </Link>

          <nav className="flex items-center gap-1 rounded-pill bg-hourglass-bg/80 p-1 border border-hourglass-border-soft">
            {tabs.map((tab) => {
              const active = tab.key === currentSection;
              return (
                <Link
                  key={tab.key}
                  href={tab.href}
                  className={cn(
                    'px-3.5 py-1.5 text-[13px] rounded-pill transition-all duration-150',
                    active
                      ? 'bg-white text-hourglass-black shadow-card font-medium'
                      : 'text-hourglass-muted hover:text-hourglass-black'
                  )}
                  aria-current={active ? 'page' : undefined}
                >
                  {tab.label}
                </Link>
              );
            })}
          </nav>

          <Badge tone={STATUS_TONE[status]} size="md" className="hidden sm:inline-flex">
            <span
              className={cn(
                'inline-block h-1.5 w-1.5 rounded-full',
                status === 'complete' && 'bg-hourglass-green',
                status === 'analyzing' && 'bg-purple-500 animate-pulse-soft',
                status === 'interviewing' && 'bg-amber-500 animate-pulse-soft',
                status === 'setup' && 'bg-gray-400'
              )}
            />
            {STATUS_LABEL[status]}
          </Badge>
        </div>
      </div>
    </header>
  );
}
