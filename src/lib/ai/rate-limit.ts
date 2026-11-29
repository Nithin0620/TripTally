import { NextRequest, NextResponse } from 'next/server';

export interface RateLimitConfig {
  windowMs: number;
  maxRequests: number;
  message?: string;
  keyPrefix?: string;
}

export interface AIRateLimitResult {
  limited: boolean;
  retryAfterSec: number;
  limit: number;
  remaining: number;
  resetAt: number;
}

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const DEFAULT_WINDOW_MS = 60_000;
const DEFAULT_MAX_REQUESTS = 15;

const globalStore = globalThis as typeof globalThis & {
  __tripTallyAIRateLimitStore?: Map<string, RateLimitEntry>;
};

function getStore(): Map<string, RateLimitEntry> {
  if (!globalStore.__tripTallyAIRateLimitStore) {
    globalStore.__tripTallyAIRateLimitStore = new Map<string, RateLimitEntry>();
  }
  return globalStore.__tripTallyAIRateLimitStore;
}

export function getClientIpFromHeaders(headers: Headers): string {
  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0]?.trim() || 'unknown';
  }
  return headers.get('x-real-ip') || 'unknown';
}

export function getRateLimitIdentity(headers: Headers): string {
  const userId = headers.get('x-user-id');
  if (userId) return `user:${userId}`;
  return `ip:${getClientIpFromHeaders(headers)}`;
}

export function checkAIRateLimit(
  key: string,
  options?: { windowMs?: number; maxRequests?: number }
): AIRateLimitResult {
  const windowMs = options?.windowMs ?? DEFAULT_WINDOW_MS;
  const maxRequests = options?.maxRequests ?? DEFAULT_MAX_REQUESTS;
  const now = Date.now();
  const store = getStore();
  const existing = store.get(key);

  if (!existing || now >= existing.resetAt) {
    const resetAt = now + windowMs;
    store.set(key, { count: 1, resetAt });
    return {
      limited: false,
      retryAfterSec: Math.ceil(windowMs / 1000),
      limit: maxRequests,
      remaining: Math.max(0, maxRequests - 1),
      resetAt,
    };
  }

  existing.count += 1;
  store.set(key, existing);
  const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));

  return {
    limited: existing.count > maxRequests,
    retryAfterSec,
    limit: maxRequests,
    remaining: Math.max(0, maxRequests - existing.count),
    resetAt: existing.resetAt,
  };
}

export function cleanupAIRateLimitStore(): void {
  const now = Date.now();
  const store = getStore();
  for (const [key, entry] of store.entries()) {
    if (entry.resetAt < now) store.delete(key);
  }
}

export function createRateLimiter(config: RateLimitConfig) {
  const {
    windowMs,
    maxRequests,
    message = 'Too many requests, please try again later.',
    keyPrefix = 'route',
  } = config;

  return function rateLimitMiddleware(request: NextRequest): NextResponse | null {
    const key = `${keyPrefix}:${getRateLimitIdentity(request.headers)}`;
    const result = checkAIRateLimit(key, { windowMs, maxRequests });

    if (!result.limited) return null;

    return NextResponse.json(
      {
        success: false,
        error: message,
        retryAfter: result.retryAfterSec,
      },
      {
        status: 429,
        headers: {
          'Retry-After': result.retryAfterSec.toString(),
          'X-RateLimit-Limit': result.limit.toString(),
          'X-RateLimit-Remaining': result.remaining.toString(),
          'X-RateLimit-Reset': new Date(result.resetAt).toISOString(),
        },
      }
    );
  };
}

if (typeof setInterval !== 'undefined') {
  setInterval(cleanupAIRateLimitStore, 60 * 60 * 1000);
}
