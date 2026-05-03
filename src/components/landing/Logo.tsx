import Link from 'next/link';
import { cn } from '@/lib/utils';

/**
 * AuditFlow logo.
 *
 * Two visual marks live here:
 *   - <Logo />        -> the new refined mark (default)
 *   - <LogoLegacy />  -> the original Lucide-hourglass-in-square mark
 *
 * If the new one ever feels off, swap the import in Nav.tsx for LogoLegacy
 * and you're back to the previous look without losing any work.
 */

interface LogoProps {
  href?: string;
  className?: string;
}

export function Logo({ href = '/', className }: LogoProps) {
  return (
    <Link
      href={href}
      aria-label="AuditFlow home"
      className={cn('group inline-flex items-center gap-2.5', className)}
    >
      {/* Logomark — custom hourglass with a "flow line" through it.
          Drawn in SVG so it scales cleanly and we control every curve. */}
      <span
        className={cn(
          'relative inline-flex h-9 w-9 items-center justify-center rounded-[10px]',
          'transition-all duration-300',
          'bg-gradient-to-br from-hourglass-green to-[#2F7A63]',
          'shadow-[0_4px_12px_-4px_rgba(61,155,127,0.45)]',
          'group-hover:shadow-[0_8px_18px_-4px_rgba(61,155,127,0.55)]',
          'group-hover:-translate-y-px'
        )}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden
          className="h-[18px] w-[18px]"
        >
          {/* Top funnel — solid white triangle */}
          <path
            d="M5.5 4.5 H18.5 A0.5 0.5 0 0 1 19 5 V5.8 C19 6.4 18.7 7 18.2 7.4 L13.4 11.2 A1.5 1.5 0 0 0 13.4 12.8 L18.2 16.6 C18.7 17 19 17.6 19 18.2 V19 A0.5 0.5 0 0 1 18.5 19.5 H5.5 A0.5 0.5 0 0 1 5 19 V18.2 C5 17.6 5.3 17 5.8 16.6 L10.6 12.8 A1.5 1.5 0 0 0 10.6 11.2 L5.8 7.4 C5.3 7 5 6.4 5 5.8 V5 A0.5 0.5 0 0 1 5.5 4.5 Z"
            fill="white"
            fillOpacity="0.96"
          />
          {/* Subtle dark dot at the waist — the "scan" point */}
          <circle cx="12" cy="12" r="1.1" fill="#2F7A63" />
        </svg>

        {/* Live "scan" pulse — top-right corner pip, very subtle */}
        <span className="absolute -right-0.5 -top-0.5 flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-50" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-white ring-1 ring-hourglass-green" />
        </span>
      </span>

      {/* Wordmark */}
      <span className="flex items-baseline gap-[3px]">
        <span className="font-display text-[21px] font-semibold leading-none tracking-[-0.022em] text-hourglass-black">
          AuditFlow
        </span>
        <span
          aria-hidden
          className="inline-block h-[5px] w-[5px] translate-y-[-1px] rounded-full bg-hourglass-green"
        />
      </span>
    </Link>
  );
}

/**
 * Original logo, kept as a fallback. To revert, change `import { Logo }`
 * to `import { LogoLegacy as Logo }` in Nav.tsx.
 */
export function LogoLegacy({ href = '/', className }: LogoProps) {
  return (
    <Link
      href={href}
      aria-label="AuditFlow home"
      className={cn('group flex items-center gap-2.5', className)}
    >
      <span
        className={cn(
          'flex h-8 w-8 items-center justify-center rounded-lg transition-all duration-300',
          'bg-hourglass-green-light text-hourglass-green',
          'group-hover:bg-hourglass-green group-hover:text-white'
        )}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-4 w-4"
          aria-hidden
        >
          <path d="M5 22h14M5 2h14" />
          <path d="M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22" />
          <path d="M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2" />
        </svg>
      </span>
      <span className="font-serif text-[22px] leading-none tracking-tight text-hourglass-black">
        AuditFlow
      </span>
    </Link>
  );
}
