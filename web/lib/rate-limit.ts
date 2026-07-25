/**
 * Rate limiting with two interchangeable backends:
 *
 * - **Upstash Redis** sliding window when `UPSTASH_REDIS_REST_URL` and
 *   `UPSTASH_REDIS_REST_TOKEN` are set. Counters are shared, so the limit holds
 *   across serverless instances.
 * - **In-memory** sliding window otherwise, so local dev and single-instance
 *   self-hosting work with no extra infrastructure.
 *
 * Redis failures fall back to the in-memory limiter rather than rejecting
 * traffic: a limiter outage must not become an application outage.
 */

import type { Ratelimit } from "@upstash/ratelimit";

type Bucket = { timestamps: number[] };

const buckets = new Map<string, Bucket>();

export type RateLimitResult = {
  ok: boolean;
  remaining: number;
  retryAfterSec: number;
};

export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number,
): RateLimitResult {
  const now = Date.now();
  const cutoff = now - windowMs;
  let bucket = buckets.get(key);
  if (!bucket) {
    bucket = { timestamps: [] };
    buckets.set(key, bucket);
  }

  bucket.timestamps = bucket.timestamps.filter((t) => t > cutoff);

  if (bucket.timestamps.length >= limit) {
    const oldest = bucket.timestamps[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    return { ok: false, remaining: 0, retryAfterSec };
  }

  bucket.timestamps.push(now);
  return {
    ok: true,
    remaining: Math.max(0, limit - bucket.timestamps.length),
    retryAfterSec: 0,
  };
}

/** Periodically drop empty buckets to avoid unbounded Map growth. */
const SWEEP_EVERY = 500;
let hits = 0;
export function maybeSweepRateLimitBuckets(windowMs: number) {
  hits += 1;
  if (hits % SWEEP_EVERY !== 0) return;
  const cutoff = Date.now() - windowMs;
  for (const [key, bucket] of buckets) {
    bucket.timestamps = bucket.timestamps.filter((t) => t > cutoff);
    if (bucket.timestamps.length === 0) buckets.delete(key);
  }
}

export function isDistributedRateLimitEnabled(): boolean {
  return Boolean(
    process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN,
  );
}

/** Upstash accepts a duration string; every configured window is whole seconds. */
function windowDuration(windowMs: number): `${number} s` {
  return `${Math.max(1, Math.round(windowMs / 1000))} s`;
}

const limiters = new Map<string, Promise<Ratelimit | null>>();

/**
 * Shared by every limiter instance so an identifier that is already blocked is
 * rejected locally, without a Redis round trip, while the instance stays warm.
 */
const ephemeralCache = new Map<string, number>();

async function createLimiter(
  limit: number,
  windowMs: number,
): Promise<Ratelimit> {
  const [{ Ratelimit: RatelimitCtor }, { Redis }] = await Promise.all([
    import("@upstash/ratelimit"),
    import("@upstash/redis"),
  ]);

  return new RatelimitCtor({
    redis: new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL!,
      token: process.env.UPSTASH_REDIS_REST_TOKEN!,
    }),
    limiter: RatelimitCtor.slidingWindow(limit, windowDuration(windowMs)),
    prefix: "sangamdrive:rl",
    analytics: false,
    ephemeralCache,
    timeout: 1_500,
  });
}

function getLimiter(limit: number, windowMs: number) {
  const cacheKey = `${limit}:${windowMs}`;
  let limiter = limiters.get(cacheKey);
  if (!limiter) {
    limiter = createLimiter(limit, windowMs).catch((error) => {
      console.warn(
        "[rate-limit] Upstash init failed, using in-memory limiter",
        error,
      );
      return null;
    });
    limiters.set(cacheKey, limiter);
  }
  return limiter;
}

function inMemory(key: string, limit: number, windowMs: number) {
  maybeSweepRateLimitBuckets(windowMs);
  return checkRateLimit(key, limit, windowMs);
}

/**
 * Consume one token for `key`. Prefer this over `checkRateLimit` in route
 * handlers — it picks the distributed backend when one is configured.
 */
export async function enforceRateLimit(
  key: string,
  limit: number,
  windowMs: number,
): Promise<RateLimitResult> {
  if (!isDistributedRateLimitEnabled()) {
    return inMemory(key, limit, windowMs);
  }

  const limiter = await getLimiter(limit, windowMs);
  if (!limiter) return inMemory(key, limit, windowMs);

  try {
    const { success, remaining, reset } = await limiter.limit(key);
    return {
      ok: success,
      remaining,
      retryAfterSec: success
        ? 0
        : Math.max(1, Math.ceil((reset - Date.now()) / 1000)),
    };
  } catch (error) {
    console.warn("[rate-limit] Upstash call failed, using in-memory limiter", error);
    return inMemory(key, limit, windowMs);
  }
}
