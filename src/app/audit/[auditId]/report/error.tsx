'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { AlertTriangle, ArrowLeft, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export default function ReportErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[report page error]', error);
  }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center px-6 py-section">
      <div className="max-w-[520px] w-full text-center">
        <div className="mx-auto mb-6 inline-flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-amber-600 border border-amber-100">
          <AlertTriangle className="h-6 w-6" strokeWidth={2.2} />
        </div>
        <h1 className="font-serif text-display-md text-hourglass-black leading-tight">
          The report could not be rendered.
        </h1>
        <p className="mt-5 text-[15px] leading-relaxed text-hourglass-body">
          The analysis pipeline returned data the renderer did not expect. The
          underlying audit is safe — try regenerating the report, or go back to
          the dashboard.
        </p>
        {error.digest && (
          <p className="mt-3 font-mono text-[11px] uppercase tracking-wider text-hourglass-muted">
            ref: {error.digest}
          </p>
        )}
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button
            variant="primary"
            leadingIcon={<RotateCcw className="h-3.5 w-3.5" strokeWidth={2.2} />}
            onClick={() => reset()}
          >
            Regenerate
          </Button>
          <Link href="/audits">
            <Button
              variant="secondary"
              leadingIcon={<ArrowLeft className="h-3.5 w-3.5" strokeWidth={2.2} />}
            >
              All audits
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
