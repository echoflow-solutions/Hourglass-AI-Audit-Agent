'use client';

/**
 * LivePip
 *
 * A small, intentionally subtle pulse-and-label indicator that shows when
 * realtime updates are flowing. Two visual states:
 *
 *   - Idle (subscribed but no recent event): solid green dot, "Live" label.
 *   - Just pulsed (event within the last 3s): same dot with a soft expanding
 *     ring + slightly bumped opacity, fading back to idle automatically.
 *
 * Receiving `isLive=false` causes the component to render nothing — the parent
 * decides whether to mount it at all.
 */

import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

export interface LivePipProps {
  isLive: boolean;
  lastUpdate: number | null;
  className?: string;
}

const FRESH_WINDOW_MS = 3000;

export function LivePip({ isLive, lastUpdate, className }: LivePipProps) {
  const [isFresh, setIsFresh] = useState(false);

  useEffect(() => {
    if (!lastUpdate) return;
    setIsFresh(true);
    const timer = window.setTimeout(() => setIsFresh(false), FRESH_WINDOW_MS);
    return () => window.clearTimeout(timer);
  }, [lastUpdate]);

  if (!isLive) return null;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-pill border px-2 py-0.5',
        'border-hourglass-green/25 bg-hourglass-green-light',
        'text-[10px] font-medium uppercase tracking-[0.14em] text-hourglass-green',
        'transition-all duration-300',
        isFresh && 'shadow-green-glow',
        className
      )}
      role="status"
      aria-live="polite"
      title={isFresh ? 'Just updated' : 'Realtime updates active'}
    >
      <span className="relative inline-flex h-1.5 w-1.5 items-center justify-center">
        <span
          className={cn(
            'absolute inset-0 rounded-full bg-hourglass-green/60',
            'animate-pulse-soft'
          )}
        />
        {isFresh && (
          <span
            className="absolute -inset-1 rounded-full bg-hourglass-green/30 animate-fade-in"
            aria-hidden="true"
          />
        )}
        <span className="relative inline-block h-1.5 w-1.5 rounded-full bg-hourglass-green" />
      </span>
      Live
    </span>
  );
}
