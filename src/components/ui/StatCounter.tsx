'use client';

import { useEffect, useRef, useState } from 'react';
import { cn, formatCurrency } from '@/lib/utils';

export type StatFormat =
  | 'number'
  | 'currency'
  | 'currency-compact'
  | 'percent';

export interface StatCounterProps {
  value: number;
  label?: string;
  prefix?: string;
  suffix?: string;
  /** Optional className applied only to the suffix (e.g. green "+"). */
  suffixClassName?: string;
  decimals?: number;
  duration?: number;
  className?: string;
  /**
   * Built-in format mode. Use this when calling from a server component since
   * function props cannot cross the server/client boundary.
   */
  formatAs?: StatFormat;
  /**
   * Custom formatter. Only callable from client components.
   */
  format?: (value: number) => string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export function StatCounter({
  value,
  label,
  prefix = '',
  suffix = '',
  suffixClassName,
  decimals = 0,
  duration = 1400,
  className,
  format,
  formatAs,
  size = 'lg',
}: StatCounterProps) {
  const [display, setDisplay] = useState(0);
  const startedRef = useRef(false);
  const elementRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!elementRef.current) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && !startedRef.current) {
            startedRef.current = true;
            const start = performance.now();
            const animate = (now: number) => {
              const elapsed = now - start;
              const progress = Math.min(elapsed / duration, 1);
              const eased = 1 - Math.pow(1 - progress, 3);
              setDisplay(value * eased);
              if (progress < 1) requestAnimationFrame(animate);
              else setDisplay(value);
            };
            requestAnimationFrame(animate);
          }
        }
      },
      { threshold: 0.4 }
    );

    observer.observe(elementRef.current);
    return () => observer.disconnect();
  }, [value, duration]);

  const formatted = format
    ? format(display)
    : formatAs === 'currency-compact'
      ? formatCurrency(display, { compact: true })
      : formatAs === 'currency'
        ? formatCurrency(display)
        : formatAs === 'percent'
          ? `${display.toLocaleString('en-AU', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}%`
          : display.toLocaleString('en-AU', {
              minimumFractionDigits: decimals,
              maximumFractionDigits: decimals,
            });

  const sizeClass = {
    sm: 'text-2xl md:text-3xl',
    md: 'text-3xl md:text-4xl',
    lg: 'text-4xl md:text-5xl lg:text-6xl',
    xl: 'text-5xl md:text-6xl lg:text-7xl',
  }[size];

  return (
    <div ref={elementRef} className={cn('flex flex-col', className)}>
      <span
        className={cn(
          'font-mono font-medium text-hourglass-black tabular-nums tracking-tight leading-none',
          sizeClass
        )}
      >
        {prefix}
        {formatted}
        {suffix && (
          <span className={cn(suffixClassName)}>{suffix}</span>
        )}
      </span>
      {label && (
        <span className="mt-3 text-eyebrow uppercase text-hourglass-muted">
          {label}
        </span>
      )}
    </div>
  );
}
