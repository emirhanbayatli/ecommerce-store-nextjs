import "server-only";

interface RateLimitEntry {
  timestamps: number[];
}

const buckets = new Map<string, RateLimitEntry>();
const MAX_BUCKETS = 10000;

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
}

function pruneBuckets(now: number, windowMs: number) {
  if (buckets.size < MAX_BUCKETS) {
    return;
  }
  for (const [key, entry] of buckets.entries()) {
    const active = entry.timestamps.filter((ts) => now - ts < windowMs);
    if (active.length === 0) {
      buckets.delete(key);
    } else {
      entry.timestamps = active;
    }
  }
}

export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number,
): RateLimitResult {
  const now = Date.now();
  pruneBuckets(now, windowMs);

  const entry = buckets.get(key) ?? { timestamps: [] };
  const recent = entry.timestamps.filter((ts) => now - ts < windowMs);

  if (recent.length >= limit) {
    const oldest = recent[0];
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((windowMs - (now - oldest)) / 1000),
    );
    entry.timestamps = recent;
    buckets.set(key, entry);
    return { allowed: false, retryAfterSeconds };
  }

  recent.push(now);
  entry.timestamps = recent;
  buckets.set(key, entry);
  return { allowed: true, retryAfterSeconds: 0 };
}
