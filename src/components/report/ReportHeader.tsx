'use client';

import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Download,
  FileJson,
  FileText,
  Loader2,
  Printer,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { downloadFile, exportReportToMarkdown } from '@/lib/report-export';
import { cn } from '@/lib/utils';
import type { AuditReport, AuditWithMembers } from '@/types';

export interface ReportHeaderProps {
  audit: AuditWithMembers;
  report: AuditReport;
}

const TEAM_SIZE_LABELS: Record<string, string> = {
  '1-5': '1-5 person',
  '6-20': '6-20 person',
  '21-50': '21-50 person',
  '50+': '50+ person',
};

export function ReportHeader({ audit, report }: ReportHeaderProps) {
  const [downloadOpen, setDownloadOpen] = useState(false);
  const [pdfBuilding, setPdfBuilding] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const downloadRef = useRef<HTMLDivElement>(null);

  const reportDate = new Date(report.created_at);
  const dateLabel = reportDate.toLocaleDateString('en-AU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const teamSizeLabel = audit.team_size
    ? TEAM_SIZE_LABELS[audit.team_size]
    : 'small';

  // Click-outside to close the dropdown
  useEffect(() => {
    if (!downloadOpen) return;
    const onClickOutside = (event: MouseEvent) => {
      if (
        downloadRef.current &&
        !downloadRef.current.contains(event.target as Node)
      ) {
        setDownloadOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, [downloadOpen]);

  // Filenames follow the pattern:
  //   AuditFlow_<DocType>_<Title_Cased_Company>_<YYYY-MM-DD>.<ext>
  // e.g. AuditFlow_Report_Freshly_Pressed_2026-05-01.pdf
  // Title_Case + underscores reads cleanly in any filesystem and gives the
  // brand, type, subject, and date at a glance.
  const titleCasedCompany = toTitleCaseUnderscored(audit.company_name) || 'Audit';
  const isoDate = reportDate.toISOString().slice(0, 10);
  const reportFilename = `AuditFlow_Report_${titleCasedCompany}_${isoDate}`;
  const dataFilename = `AuditFlow_Audit_Data_${titleCasedCompany}_${isoDate}`;

  function handlePrint() {
    if (typeof window !== 'undefined') {
      window.print();
    }
  }

  function handleDownloadMarkdown() {
    const md = exportReportToMarkdown(audit, report);
    downloadFile(`${reportFilename}.md`, md, 'text/markdown;charset=utf-8');
    setDownloadOpen(false);
  }

  function handleDownloadJson() {
    const payload = {
      audit: {
        id: audit.id,
        company_name: audit.company_name,
        company_description: audit.company_description,
        industry: audit.industry,
        team_size: audit.team_size,
      },
      team_members: audit.team_members,
      workflows: audit.workflows,
      patterns: audit.patterns,
      report,
    };
    downloadFile(
      `${dataFilename}.json`,
      JSON.stringify(payload, null, 2),
      'application/json'
    );
    setDownloadOpen(false);
  }

  async function handleSaveAsPdf() {
    if (pdfBuilding) return;
    setPdfBuilding(true);
    setPdfError(null);
    setDownloadOpen(false);
    try {
      // Lazy-load the PDF generator. Adds ~750KB to the chunk only on first
      // download, never to the rest of the app.
      const { generatePdfBlob } = await import('@/lib/report-pdf');
      const blob = await generatePdfBlob(audit, report);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${reportFilename}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('[report-pdf] generation failed', err);
      setPdfError('Could not generate PDF. Try Markdown export instead.');
    } finally {
      setPdfBuilding(false);
    }
  }

  return (
    <header className="container-content pt-16 pb-12 md:pt-24 md:pb-16">
      <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
        <div className="max-w-3xl">
          <div className="eyebrow mb-6 flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5" strokeWidth={2.2} />
            AI Efficiency Audit Report &middot; {dateLabel}
          </div>

          <h1 className="font-serif text-display-lg text-hourglass-black leading-[1.05] tracking-tight">
            {audit.company_name}
          </h1>

          <p className="mt-5 text-[18px] md:text-[20px] text-hourglass-body leading-relaxed">
            {audit.industry ? <span>{audit.industry}</span> : null}
            {audit.industry ? (
              <span className="mx-3 text-hourglass-muted">&middot;</span>
            ) : null}
            <span>{teamSizeLabel} team</span>
          </p>

          <p className="mt-3 text-[13px] text-hourglass-muted tracking-wide">
            Prepared by AuditFlow
            <span className="mx-2">&middot;</span>
            Autonomous AI Audit Agent
          </p>
        </div>

        {/* Action buttons — hidden in print */}
        <div className="flex items-center gap-3 print:hidden">
          <Button
            variant="secondary"
            size="md"
            leadingIcon={<Printer className="h-4 w-4" strokeWidth={2.1} />}
            onClick={handlePrint}
          >
            Print
          </Button>

          {/* Download dropdown */}
          <div ref={downloadRef} className="relative">
            <button
              type="button"
              onClick={() => setDownloadOpen((v) => !v)}
              disabled={pdfBuilding}
              className={cn(
                'inline-flex items-center gap-2 rounded-pill bg-hourglass-green px-6 py-3 text-[15px] font-medium text-white shadow-green-glow transition-all duration-200',
                'hover:bg-hourglass-green-hover hover:-translate-y-px',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hourglass-green/40 focus-visible:ring-offset-2 focus-visible:ring-offset-hourglass-bg',
                'disabled:opacity-80 disabled:cursor-wait disabled:hover:translate-y-0'
              )}
              aria-haspopup="menu"
              aria-expanded={downloadOpen}
            >
              {pdfBuilding ? (
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2.1} />
              ) : (
                <Download className="h-4 w-4" strokeWidth={2.1} />
              )}
              {pdfBuilding ? 'Building PDF…' : 'Download'}
              {!pdfBuilding && (
                <ChevronDown
                  className={cn(
                    'h-3.5 w-3.5 opacity-90 transition-transform duration-200',
                    downloadOpen && 'rotate-180'
                  )}
                  strokeWidth={2.4}
                />
              )}
            </button>

            {downloadOpen && (
              <div
                role="menu"
                className="absolute right-0 top-full z-30 mt-2 w-[380px] overflow-hidden rounded-card border border-hourglass-border bg-white shadow-card-hover animate-fade-in"
              >
                <div className="flex items-center justify-between border-b border-hourglass-border-soft bg-hourglass-bg/40 px-4 py-2.5">
                  <span className="text-eyebrow uppercase text-hourglass-muted">
                    Export format
                  </span>
                  <span className="text-[10.5px] font-mono uppercase tracking-wider text-hourglass-muted/80">
                    3 options
                  </span>
                </div>
                <DownloadOption
                  icon={<FileText className="h-4 w-4" strokeWidth={2} />}
                  title="Branded PDF"
                  description="Multi-page, fully styled, with disclaimer."
                  onClick={handleSaveAsPdf}
                  highlight
                  badge="Recommended"
                />
                <div className="h-px bg-hourglass-border-soft" />
                <DownloadOption
                  icon={<FileText className="h-4 w-4" strokeWidth={2} />}
                  title="Markdown (.md)"
                  description="Structured text. Opens anywhere."
                  onClick={handleDownloadMarkdown}
                />
                <div className="h-px bg-hourglass-border-soft" />
                <DownloadOption
                  icon={<FileJson className="h-4 w-4" strokeWidth={2} />}
                  title="Raw JSON"
                  description="Full audit data for developers."
                  onClick={handleDownloadJson}
                />
              </div>
            )}

            {pdfError && (
              <div className="absolute right-0 top-full mt-2 w-[300px] rounded-card border border-red-100 bg-red-50/90 px-3.5 py-2.5 text-[12px] leading-relaxed text-red-800 shadow-card animate-fade-in">
                {pdfError}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

function DownloadOption({
  icon,
  title,
  description,
  onClick,
  highlight = false,
  badge,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  onClick: () => void;
  highlight?: boolean;
  badge?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      role="menuitem"
      className={cn(
        'group/opt flex w-full items-center gap-3 px-4 py-3 text-left transition-colors duration-150',
        'hover:bg-hourglass-green-light/50',
        highlight && 'bg-hourglass-green-light/30'
      )}
    >
      <span
        className={cn(
          'flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg transition-colors duration-200',
          highlight
            ? 'bg-hourglass-green text-white'
            : 'bg-hourglass-green-light text-hourglass-green group-hover/opt:bg-hourglass-green group-hover/opt:text-white'
        )}
      >
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="text-[13.5px] font-semibold text-hourglass-black truncate">
            {title}
          </span>
          {badge && (
            <span className="inline-flex items-center rounded-pill bg-hourglass-green/12 px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-[0.12em] text-hourglass-green">
              {badge}
            </span>
          )}
        </div>
        <div className="mt-0.5 text-[12px] leading-snug text-hourglass-muted truncate">
          {description}
        </div>
      </div>
      <span
        aria-hidden
        className="text-[14px] text-hourglass-muted/40 transition-all duration-200 group-hover/opt:translate-x-0.5 group-hover/opt:text-hourglass-green"
      >
        →
      </span>
    </button>
  );
}

/**
 * Convert a free-form string into a Title_Case_Underscored token suitable for
 * filenames. Strips punctuation, collapses whitespace, capitalises each word.
 *
 *   "Freshly Pressed"          -> "Freshly_Pressed"
 *   "McDonald's & Co."         -> "Mcdonald_S_Co"
 *   "Acme - Foo / Bar Inc."    -> "Acme_Foo_Bar_Inc"
 *   "  spaced   words  "       -> "Spaced_Words"
 */
function toTitleCaseUnderscored(input: string): string {
  return input
    .replace(/[^a-zA-Z0-9\s-]+/g, ' ')
    .split(/[\s_-]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join('_');
}
