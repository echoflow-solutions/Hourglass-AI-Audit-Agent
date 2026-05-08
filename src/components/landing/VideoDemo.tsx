'use client';

import { useState } from 'react';
import { Play, Clock, Hourglass, Sparkles } from 'lucide-react';

/**
 * YouTube video walkthrough embed.
 *
 * Pass the YouTube video ID via VIDEO_ID below. While VIDEO_ID is the
 * placeholder string, the section renders a styled "coming soon" frame.
 * Once a real ID is set, the section becomes a lazy-loaded YouTube embed:
 * the poster thumbnail loads first, the iframe is only injected on click.
 *
 * To swap in the real video later, change VIDEO_ID to the YouTube video ID
 * (the part after `v=` in a youtube.com URL, or after youtu.be/).
 */
// Typed as string (rather than the literal) so the `=== 'PLACEHOLDER'`
// fallback check below remains type-valid even when a real ID is set.
const VIDEO_ID: string = '9xZkcLLJk5w';
const VIDEO_TITLE = 'AuditFlow product walkthrough';
const VIDEO_DURATION = '~3 min';

const isPlaceholder = VIDEO_ID === 'PLACEHOLDER';

export function VideoDemo() {
  const [playing, setPlaying] = useState(false);

  return (
    <section
      id="walkthrough"
      className="scroll-mt-[80px] pb-section-lg pt-12 md:pt-16"
    >
      <div className="container-content">
        <div className="max-w-3xl">
          <p className="eyebrow">Watch the walkthrough</p>
          <h2 className="mt-5 text-display-lg text-balance text-hourglass-black">
            A three-minute tour of every screen.
          </h2>
          <p className="mt-6 max-w-prose text-lg leading-relaxed text-hourglass-body text-pretty">
            If you would rather not click around yourself, watch the full audit
            flow narrated end to end. Hero, dashboard, live interview, pattern
            analysis, and the generated report.
          </p>

          {/* Meta strip */}
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-hourglass-muted">
            <span className="inline-flex items-center gap-2">
              <Clock className="h-3.5 w-3.5 text-hourglass-green" strokeWidth={2.4} />
              <span className="font-mono">{VIDEO_DURATION}</span>
            </span>
            <span aria-hidden className="h-1 w-1 rounded-full bg-hourglass-border" />
            <span className="inline-flex items-center gap-2">
              <Sparkles className="h-3.5 w-3.5 text-hourglass-green" strokeWidth={2.4} />
              <span>Narrated by the builder</span>
            </span>
          </div>
        </div>

        {/* Video frame */}
        <div className="relative mt-12">
          {/* Soft green ambient glow under the frame */}
          <div
            aria-hidden
            className="pointer-events-none absolute -inset-6 -z-10 rounded-[40px] opacity-70 blur-3xl"
            style={{
              background:
                'radial-gradient(50% 50% at 50% 50%, rgba(61, 155, 127, 0.18) 0%, transparent 70%)',
            }}
          />

          <div className="relative mx-auto max-w-5xl">
            <div className="relative aspect-video overflow-hidden rounded-[20px] border border-hourglass-border bg-hourglass-black shadow-card-hover">
              {isPlaceholder ? (
                <PlaceholderFrame />
              ) : playing ? (
                <iframe
                  src={`https://www.youtube.com/embed/${VIDEO_ID}?autoplay=1&rel=0&modestbranding=1`}
                  title={VIDEO_TITLE}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="absolute inset-0 h-full w-full"
                />
              ) : (
                <PosterFrame
                  videoId={VIDEO_ID}
                  title={VIDEO_TITLE}
                  onPlay={() => setPlaying(true)}
                />
              )}
            </div>

            {/* Decorative shadow base under the frame */}
            <div
              aria-hidden
              className="mx-auto mt-2 h-6 w-[88%] rounded-[40px] opacity-40 blur-2xl"
              style={{
                background:
                  'linear-gradient(to bottom, rgba(26, 26, 26, 0.18), transparent)',
              }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

/* --------------------------------------------------------------------- */

function PlaceholderFrame() {
  return (
    <div
      className="relative flex h-full w-full items-center justify-center overflow-hidden"
      style={{
        background:
          'radial-gradient(circle at 30% 20%, rgba(61, 155, 127, 0.30) 0%, transparent 55%), radial-gradient(circle at 80% 70%, rgba(61, 155, 127, 0.18) 0%, transparent 60%), #1A1A1A',
      }}
    >
      {/* Faint grid texture */}
      <div
        aria-hidden
        className="absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255, 255, 255, 1) 1px, transparent 1px), linear-gradient(to bottom, rgba(255, 255, 255, 1) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }}
      />

      {/* Faux YouTube chrome — top progress dot */}
      <div className="absolute left-5 top-5 flex items-center gap-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-md bg-white/10 text-white">
          <Hourglass className="h-3.5 w-3.5" strokeWidth={2.2} />
        </span>
        <span className="font-mono text-[11px] uppercase tracking-wider text-white/60">
          AuditFlow · Walkthrough
        </span>
      </div>

      <div className="absolute right-5 top-5 inline-flex items-center gap-1.5 rounded-pill bg-white/10 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-white/85 backdrop-blur-md">
        <span className="h-1.5 w-1.5 rounded-full bg-amber-300 animate-pulse-soft" />
        Coming soon
      </div>

      {/* Centre — large play button + label */}
      <div className="relative flex flex-col items-center gap-5 text-center">
        <button
          type="button"
          disabled
          aria-label="Demo video coming soon"
          className="group relative flex h-20 w-20 items-center justify-center rounded-full bg-white/95 shadow-[0_18px_40px_-10px_rgba(0,0,0,0.5)] cursor-not-allowed"
        >
          <span
            aria-hidden
            className="absolute inset-0 rounded-full bg-white/30 blur-xl"
          />
          <Play
            className="relative ml-1 h-7 w-7 fill-hourglass-black text-hourglass-black"
            strokeWidth={1.5}
          />
        </button>

        <div className="space-y-1.5">
          <p className="font-display text-[22px] font-semibold text-white">
            Walkthrough video coming soon
          </p>
          <p className="font-mono text-[12px] uppercase tracking-[0.18em] text-white/60">
            Linked here once published
          </p>
        </div>
      </div>

      {/* Bottom mock-progress bar */}
      <div className="absolute inset-x-5 bottom-5 flex items-center gap-3">
        <span className="font-mono text-[11px] tabular-nums text-white/60">
          0:00
        </span>
        <div className="relative h-0.5 flex-1 overflow-hidden rounded-full bg-white/15">
          <div className="absolute inset-y-0 left-0 w-0 rounded-full bg-hourglass-green" />
        </div>
        <span className="font-mono text-[11px] tabular-nums text-white/60">
          ~3:00
        </span>
      </div>
    </div>
  );
}

/* --------------------------------------------------------------------- */

interface PosterFrameProps {
  videoId: string;
  title: string;
  onPlay: () => void;
}

function PosterFrame({ videoId, title, onPlay }: PosterFrameProps) {
  // YouTube serves multiple thumbnail sizes; maxresdefault is highest quality.
  const poster = `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`;

  return (
    <button
      type="button"
      onClick={onPlay}
      aria-label={`Play ${title}`}
      className="group relative h-full w-full overflow-hidden"
    >
      {/* Poster image */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={poster}
        alt={title}
        loading="lazy"
        className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
        onError={(event) => {
          // Fall back to standard quality if maxres isn't available
          const target = event.currentTarget;
          if (!target.dataset.fallback) {
            target.dataset.fallback = '1';
            target.src = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
          }
        }}
      />

      {/* Dark overlay */}
      <div
        aria-hidden
        className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/10 to-transparent transition-opacity duration-300 group-hover:from-black/55"
      />

      {/* Play button */}
      <span
        aria-hidden
        className="absolute left-1/2 top-1/2 flex h-20 w-20 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 shadow-[0_18px_40px_-10px_rgba(0,0,0,0.5)] transition-all duration-300 group-hover:scale-110 group-hover:bg-white"
      >
        <Play
          className="ml-1 h-7 w-7 fill-hourglass-black text-hourglass-black"
          strokeWidth={1.5}
        />
      </span>

      {/* Bottom-left title */}
      <span
        aria-hidden
        className="absolute bottom-5 left-5 right-5 font-display text-[18px] font-semibold text-white drop-shadow"
      >
        {title}
      </span>
    </button>
  );
}
