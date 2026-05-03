import Link from 'next/link';
import { Hourglass } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export default function NotFound() {
  return (
    <div className="min-h-screen crosshatch-bg flex flex-col">
      <header className="container-content flex h-16 items-center md:h-[72px]">
        <Link href="/" className="group flex items-center gap-2.5" aria-label="AuditFlow home">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-hourglass-green-light text-hourglass-green transition-all duration-300 group-hover:bg-hourglass-green group-hover:text-white">
            <Hourglass className="h-4 w-4" strokeWidth={2.2} />
          </span>
          <span className="font-serif text-[22px] leading-none tracking-tight text-hourglass-black">
            AuditFlow
          </span>
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center px-6">
        <div className="max-w-prose flex flex-col items-center text-center gap-6">
          <p className="text-eyebrow uppercase text-hourglass-green">Lost thread</p>
          <h1 className="font-serif text-[120px] md:text-[160px] leading-none text-hourglass-black tracking-tight">
            404
          </h1>
          <p className="font-serif text-[28px] md:text-[32px] leading-tight text-hourglass-black">
            We couldn&rsquo;t find that audit.
          </p>
          <p className="text-[15px] text-hourglass-muted max-w-[460px]">
            The page or audit you&rsquo;re looking for might have been moved, reset, or never
            existed. Let&rsquo;s get you back on track.
          </p>
          <div className="flex items-center gap-3 mt-2">
            <Link href="/">
              <Button showArrow>Back to home</Button>
            </Link>
            <Link href="/demo">
              <Button variant="secondary">Try the demo</Button>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
