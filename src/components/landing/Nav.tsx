'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Logo } from '@/components/landing/Logo';
import { cn } from '@/lib/utils';

// Anchor links scroll to sections on the home page.
// Page links (those without a `#` prefix) navigate to a separate route and
// get rendered with Next.js <Link> for client-side routing.
const NAV_LINKS: Array<{ href: string; label: string }> = [
  { href: '#problem', label: 'Problem' },
  { href: '#how-it-works', label: 'How it works' },
  { href: '#capabilities', label: 'Capabilities' },
  { href: '#demo', label: 'Demo' },
  { href: '#walkthrough', label: 'Walkthrough' },
  { href: '#built-by', label: 'Built by' },
  { href: '/audits', label: 'Audits' },
];

export function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 8);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Lock body scroll when mobile menu open
  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  return (
    <header
      className={cn(
        'fixed top-0 inset-x-0 z-50 transition-all duration-300',
        scrolled
          ? 'bg-white/85 backdrop-blur-xl border-b border-hourglass-border/60 shadow-sm'
          : 'bg-[rgba(250,250,250,0.6)] backdrop-blur-md border-b border-transparent'
      )}
    >
      <div className="container-content flex h-16 items-center justify-between md:h-[72px]">
        <Logo />

        <nav className="hidden lg:flex items-center gap-0.5">
          {NAV_LINKS.map((link) => {
            const isAnchor = link.href.startsWith('#');
            const className =
              'px-2.5 py-2 text-[13.5px] text-hourglass-body hover:text-hourglass-black transition-colors duration-150';
            return isAnchor ? (
              <a key={link.href} href={link.href} className={className}>
                {link.label}
              </a>
            ) : (
              <Link key={link.href} href={link.href} className={className}>
                {link.label}
              </Link>
            );
          })}
          <div className="ml-2.5">
            <Link href="/audit/new">
              <Button size="sm" showArrow>
                Start an Audit
              </Button>
            </Link>
          </div>
        </nav>

        <button
          type="button"
          aria-label={open ? 'Close menu' : 'Open menu'}
          className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg text-hourglass-black hover:bg-hourglass-black/5"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile drawer */}
      <div
        className={cn(
          'lg:hidden overflow-hidden transition-[max-height,opacity] duration-300 ease-out',
          'bg-white/95 backdrop-blur-xl border-b border-hourglass-border/60',
          open ? 'max-h-[28rem] opacity-100' : 'max-h-0 opacity-0'
        )}
      >
        <div className="container-content py-6 flex flex-col gap-1">
          {NAV_LINKS.map((link) => {
            const isAnchor = link.href.startsWith('#');
            const className =
              'px-3 py-3 text-[15px] text-hourglass-body hover:text-hourglass-black border-b border-hourglass-border-soft last:border-none';
            return isAnchor ? (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className={className}
              >
                {link.label}
              </a>
            ) : (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className={className}
              >
                {link.label}
              </Link>
            );
          })}
          <div className="pt-4">
            <Link href="/audit/new" onClick={() => setOpen(false)} className="block">
              <Button showArrow className="w-full">
                Start an Audit
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
