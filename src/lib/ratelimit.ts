import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

const DAILY_LIMIT = 15;
const WINDOW_MS = 24 * 60 * 60 * 1000;

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  limit: number;
  resetAt: number;
}

interface MemoryBucket {
  count: number;
  resetAt: number;
}

const memoryBuckets = new Map<string, MemoryBucket>();
let upstashLimiter: Ratelimit | null = null;
let warnedFallback = false;

function getUpstashLimiter(): Ratelimit | null {
  if (upstashLimiter) return upstashLimiter;
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) {
    if (!warnedFallback && process.env.NODE_ENV !== 'test') {
      warnedFallback = true;
      console.info(
        '[ratelimit] Upstash Redis env vars not set; using in-memory dev fallback (15 req/day/IP).',
      );
    }
    return null;
  }

  const redis = new Redis({ url, token });
  upstashLimiter = new Ratelimit({
    redis,
    limiter: Ratelimit.fixedWindow(DAILY_LIMIT, '1 d'),
    prefix: 'querylens:ai',
    analytics: false,
  });
  return upstashLimiter;
}

function checkMemoryRateLimit(key: string): RateLimitResult {
  const now = Date.now();
  const existing = memoryBuckets.get(key);
  if (!existing || now >= existing.resetAt) {
    const resetAt = now + WINDOW_MS;
    memoryBuckets.set(key, { count: 1, resetAt });
    return {
      allowed: true,
      remaining: DAILY_LIMIT - 1,
      limit: DAILY_LIMIT,
      resetAt,
    };
  }

  if (existing.count >= DAILY_LIMIT) {
    return {
      allowed: false,
      remaining: 0,
      limit: DAILY_LIMIT,
      resetAt: existing.resetAt,
    };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, DAILY_LIMIT - existing.count),
    limit: DAILY_LIMIT,
    resetAt: existing.resetAt,
  };
}

export async function checkAiRateLimit(ip: string): Promise<RateLimitResult> {
  const limiter = getUpstashLimiter();
  if (!limiter) {
    return checkMemoryRateLimit(ip);
  }

  try {
    const res = await limiter.limit(ip);
    return {
      allowed: res.success,
      remaining: res.remaining,
      limit: res.limit,
      resetAt: res.reset,
    };
  } catch {
    // Graceful fallback if Upstash is temporarily unreachable
    return checkMemoryRateLimit(ip);
  }
}
