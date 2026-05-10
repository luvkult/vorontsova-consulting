// In-memory sliding-window rate limiter. Single-instance app on cloud.ru — fine.
// For multi-instance prod swap to Upstash Redis without changing call sites.

type Bucket = { hits: number[]; resetAt: number };
const buckets = new Map<string, Bucket>();
const MAX_BUCKETS = 10_000;

export type RateLimitResult = { allowed: boolean; remaining: number; resetIn: number };

export function rateLimit(key: string, limit: number, windowSec: number): RateLimitResult {
  const now = Date.now();
  const windowMs = windowSec * 1000;
  let bucket = buckets.get(key);
  if (!bucket) {
    bucket = { hits: [], resetAt: now + windowMs };
    buckets.set(key, bucket);
  }
  bucket.hits = bucket.hits.filter((t) => now - t < windowMs);
  if (bucket.hits.length >= limit) {
    const oldest = bucket.hits[0] ?? now;
    return { allowed: false, remaining: 0, resetIn: Math.ceil((oldest + windowMs - now) / 1000) };
  }
  bucket.hits.push(now);
  bucket.resetAt = now + windowMs;
  return { allowed: true, remaining: limit - bucket.hits.length, resetIn: windowSec };
}

// Periodic GC so unused keys (e.g. burned IPs) don't grow the map forever.
export function rateLimitWithCleanup(key: string, limit: number, windowSec: number) {
  if (buckets.size > MAX_BUCKETS) {
    const now = Date.now();
    for (const [k, v] of buckets) {
      if (v.resetAt < now) buckets.delete(k);
    }
  }
  return rateLimit(key, limit, windowSec);
}
