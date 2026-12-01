type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

/** Simple in-memory per-key limit with configurable window (default 1 hour). */
export function takeRateLimit(
  key: string,
  max: number,
  windowMs = 60 * 60 * 1000,
): { ok: true } | { ok: false; retryAfterSec: number } {
  const now = Date.now();
  let bucket = buckets.get(key);
  if (!bucket || now >= bucket.resetAt) {
    bucket = { count: 0, resetAt: now + windowMs };
    buckets.set(key, bucket);
  }
  if (bucket.count >= max) {
    return {
      ok: false,
      retryAfterSec: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
    };
  }
  bucket.count += 1;
  return { ok: true };
}

/** Daily window helper (UTC day boundary via rolling 24h). */
export function takeDailyRateLimit(
  key: string,
  maxPerDay: number,
): { ok: true } | { ok: false; retryAfterSec: number } {
  return takeRateLimit(key, maxPerDay, 24 * 60 * 60 * 1000);
}

/** Test helper */
export function resetRateLimits() {
  buckets.clear();
}
