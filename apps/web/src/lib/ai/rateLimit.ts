const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_REQUESTS = 10;
const MAX_RATE_LIMIT_KEYS = 2_000;
const rateLimitBuckets = new Map<string, { startedAt: number; count: number }>();

function rateLimitKey(request: Request): string {
  return (
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip')?.trim() ||
    'unknown'
  ).slice(0, 128);
}

export function isAiRateLimited(request: Request): boolean {
  const now = Date.now();
  const key = rateLimitKey(request);
  const current = rateLimitBuckets.get(key);

  if (current && now - current.startedAt < RATE_LIMIT_WINDOW_MS) {
    if (current.count >= RATE_LIMIT_REQUESTS) return true;
    current.count += 1;
    return false;
  }

  if (rateLimitBuckets.size >= MAX_RATE_LIMIT_KEYS) {
    for (const [bucketKey, bucket] of rateLimitBuckets) {
      if (now - bucket.startedAt >= RATE_LIMIT_WINDOW_MS) rateLimitBuckets.delete(bucketKey);
    }
    if (rateLimitBuckets.size >= MAX_RATE_LIMIT_KEYS && !current) return true;
  }
  rateLimitBuckets.set(key, { startedAt: now, count: 1 });
  return false;
}
