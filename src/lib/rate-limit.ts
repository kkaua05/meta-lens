/**
 * In-memory, per-instance sliding-window rate limiter.
 *
 * NOTE: best-effort for a single instance. For multi-instance deployments,
 * back this with a shared store (e.g. Redis/Upstash).
 */
export interface RateLimiter {
  /** Returns `true` if `key` is currently rate-limited (and records this attempt if not). */
  isLimited(key: string): boolean;
}

export function createRateLimiter(maxRequests: number, windowMs: number): RateLimiter {
  const hits = new Map<string, number[]>();

  return {
    isLimited(key: string): boolean {
      const now = Date.now();
      const windowStart = now - windowMs;
      const recent = (hits.get(key) ?? []).filter((t) => t > windowStart);

      if (recent.length >= maxRequests) {
        hits.set(key, recent);
        return true;
      }

      recent.push(now);
      hits.set(key, recent);
      return false;
    },
  };
}

/** Extracts the client IP from common proxy headers (best-effort). */
export function clientIp(request: Request): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  );
}
