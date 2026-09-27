type RateLimitOptions = {
  limit: number;
  windowMs: number;
};

type RateLimitBucket = {
  count: number;
  resetAt: number;
};

export type RateLimitResult = {
  allowed: boolean;
  limit: number;
  remaining: number;
  retryAfterSeconds: number;
  resetAt: number;
};

const globalRateLimit = globalThis as typeof globalThis & {
  __homeMoneyRateLimitBuckets?: Map<string, RateLimitBucket>;
};

const buckets = globalRateLimit.__homeMoneyRateLimitBuckets ?? new Map<string, RateLimitBucket>();
globalRateLimit.__homeMoneyRateLimitBuckets = buckets;

const MAX_BUCKETS = 10_000;

function pruneExpiredBuckets(now: number) {
  if (buckets.size < MAX_BUCKETS) return;
  buckets.forEach((bucket, key) => {
    if (bucket.resetAt <= now) buckets.delete(key);
  });

  // Bound memory even when an attacker continuously rotates identifiers.
  while (buckets.size >= MAX_BUCKETS) {
    const oldestKey = buckets.keys().next().value as string | undefined;
    if (!oldestKey) break;
    buckets.delete(oldestKey);
  }
}

export function checkRateLimit(key: string, options: RateLimitOptions): RateLimitResult {
  const now = Date.now();
  pruneExpiredBuckets(now);

  const normalizedLimit = Math.max(1, Math.floor(options.limit));
  const normalizedWindowMs = Math.max(1_000, Math.floor(options.windowMs));
  const existing = buckets.get(key);
  const bucket = !existing || existing.resetAt <= now
    ? { count: 0, resetAt: now + normalizedWindowMs }
    : existing;

  bucket.count += 1;
  buckets.set(key, bucket);

  const allowed = bucket.count <= normalizedLimit;
  return {
    allowed,
    limit: normalizedLimit,
    remaining: Math.max(0, normalizedLimit - bucket.count),
    retryAfterSeconds: allowed ? 0 : Math.max(1, Math.ceil((bucket.resetAt - now) / 1_000)),
    resetAt: bucket.resetAt
  };
}

export function getClientIdentifier(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const candidate = forwarded || request.headers.get("x-real-ip")?.trim() || "unknown";
  return candidate.slice(0, 128);
}
