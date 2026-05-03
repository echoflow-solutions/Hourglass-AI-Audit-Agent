/**
 * AuditFlow rate-limiter.
 *
 * In-memory token bucket per (key, IP) pair. Persists across Next.js
 * hot-reloads via globalThis so dev iteration doesn't reset counters every
 * file save.
 *
 * For production deploy, swap for Upstash Redis. This in-memory limiter is
 * intentionally simple — it has no replication, no eviction beyond the
 * resetIn tick, and no fairness across concurrent IPs. It is sufficient for a
 * single-instance demo deployment.
 */

import type { NextRequest } from 'next/server';

interface BucketEntry {
  count: number;
  resetAt: number; // ms epoch
}

const globalRef = globalThis as unknown as {
  __rateLimitBuckets?: Map<string, BucketEntry>;
};

function getBuckets(): Map<string, BucketEntry> {
  if (!globalRef.__rateLimitBuckets) {
    globalRef.__rateLimitBuckets = new Map();
  }
  return globalRef.__rateLimitBuckets;
}

export interface RateLimitOptions {
  /** Maximum number of requests permitted in `windowMs`. */
  max: number;
  /** Window length, in milliseconds. */
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  /** Milliseconds until the bucket resets. */
  resetIn: number;
  /** The composite key actually used — useful for debugging. */
  key: string;
}

/**
 * Best-effort IP extraction for Next.js route handlers. Falls back to a
 * literal `unknown` so the limiter still bucketises requests rather than
 * skipping them.
 */
function getClientIp(req: NextRequest): string {
  const xff = req.headers.get('x-forwarded-for');
  if (xff) {
    const first = xff.split(',')[0]?.trim();
    if (first) return first;
  }
  const real = req.headers.get('x-real-ip');
  if (real) return real;
  // Some platforms (Vercel) populate cf-connecting-ip
  const cf = req.headers.get('cf-connecting-ip');
  if (cf) return cf;
  return 'unknown';
}

/**
 * Apply a sliding-window-ish token-bucket against a (key + IP) tuple. Returns
 * whether the call is allowed, how many requests remain in the current
 * window, and how soon the window resets.
 */
export function rateLimit(
  req: NextRequest,
  key: string,
  opts: RateLimitOptions
): RateLimitResult {
  const ip = getClientIp(req);
  const compositeKey = `${key}:${ip}`;
  const now = Date.now();
  const buckets = getBuckets();

  const entry = buckets.get(compositeKey);

  if (!entry || entry.resetAt <= now) {
    // Fresh window
    const next: BucketEntry = { count: 1, resetAt: now + opts.windowMs };
    buckets.set(compositeKey, next);
    return {
      allowed: true,
      remaining: Math.max(0, opts.max - 1),
      resetIn: opts.windowMs,
      key: compositeKey,
    };
  }

  if (entry.count >= opts.max) {
    return {
      allowed: false,
      remaining: 0,
      resetIn: Math.max(0, entry.resetAt - now),
      key: compositeKey,
    };
  }

  entry.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, opts.max - entry.count),
    resetIn: Math.max(0, entry.resetAt - now),
    key: compositeKey,
  };
}

/**
 * Build the standard headers we attach to a 429 response (and useful to
 * include on successful responses too if a caller wants).
 */
export function rateLimitHeaders(result: RateLimitResult, max: number): Record<string, string> {
  const retryAfterSec = Math.max(1, Math.ceil(result.resetIn / 1000));
  return {
    'x-ratelimit-limit': String(max),
    'x-ratelimit-remaining': String(result.remaining),
    'x-ratelimit-reset': String(retryAfterSec),
    'retry-after': String(retryAfterSec),
  };
}
