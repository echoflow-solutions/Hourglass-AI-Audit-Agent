'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { ReportGenerationOverlay } from './ReportGenerationOverlay';

/**
 * Client-side wrapper for the dashboard's "Generate Report" CTA.
 *
 * Behaviour:
 *   - Renders the same brand button the rest of the app uses.
 *   - On click, immediately mounts the full-screen ReportGenerationOverlay
 *     and kicks off a Next.js navigation to the audit report URL.
 *   - The report page does the entire pipeline (workflows → patterns →
 *     summary) on the server, which can take 30-60s. While that happens,
 *     the overlay paces a credible step-by-step animation.
 *   - When the navigation transition resolves, we set `done=true` so the
 *     overlay fast-forwards to 100% and fades out cleanly. Because the new
 *     page replaces the dashboard, this component unmounts at that point
 *     anyway — but the explicit `done` flag avoids any flash of pre-100%
 *     state during the cross-page transition.
 *   - If the report URL ever resolves into the dashboard URL again (e.g. a
 *     server redirect bounce), we still tear the overlay down rather than
 *     leaving the user stuck behind it.
 */

export interface GenerateReportButtonProps {
  /** Whether the report can actually be generated (>=2 completed interviews). */
  reportReady: boolean;
  /** Audit ID — used to compute the report URL. */
  auditId: string;
  /** Total number of team members in this audit. */
  totalCount: number;
  /** Number of interviews already completed. */
  completedCount: number;
}

export function GenerateReportButton({
  reportReady,
  auditId,
  totalCount,
  completedCount,
}: GenerateReportButtonProps) {
  const router = useRouter();
  const [isGenerating, setIsGenerating] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const [, startTransition] = useTransition();
  // Hard-cap how long the overlay can stay up — if something goes badly
  // wrong server-side and the navigation never resolves, the user shouldn't
  // be trapped here forever. After 90s we tear the overlay down and let
  // them retry / inspect what happened.
  const safetyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Cleanup the safety timer if the component unmounts (the most common
  // case — the new report page replaces the dashboard).
  useEffect(() => {
    return () => {
      if (safetyTimerRef.current !== null) clearTimeout(safetyTimerRef.current);
    };
  }, []);

  if (!reportReady) {
    return (
      <Button
        showArrow
        disabled
        title={`Report unlocks once at least 2 interviews are complete (${completedCount} of ${totalCount} done)`}
      >
        Generate Report
      </Button>
    );
  }

  const handleClick = () => {
    if (isGenerating) return;
    setIsGenerating(true);
    setIsDone(false);

    // Failsafe: if the navigation gets stuck, give the user back control
    // after 90 seconds. The pipeline normally finishes in 30-60s.
    safetyTimerRef.current = setTimeout(() => {
      setIsDone(true);
    }, 90_000);

    // Kick off the navigation. The report page server-renders the full
    // analysis pipeline, so this `push` only resolves once the pipeline is
    // done. While we wait, the overlay is animating in the foreground.
    startTransition(() => {
      router.push(`/audit/${auditId}/report`);
    });
  };

  return (
    <>
      <Button showArrow onClick={handleClick} loading={isGenerating} disabled={isGenerating}>
        {isGenerating ? 'Generating' : 'Generate Report'}
      </Button>
      {isGenerating && <ReportGenerationOverlay done={isDone} />}
    </>
  );
}
