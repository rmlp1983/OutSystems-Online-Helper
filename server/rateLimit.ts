/**
 * Per-client burst limiter used by `server/handler.ts` to protect the free
 * API quotas (Tavily credits, YouTube units) from a single noisy client.
 */

/**
 * Best-effort fixed-window limiter per client key (IP). State is per warm
 * function instance, so it throttles bursts rather than enforcing a global cap.
 *
 * A global cap would need shared storage (for example a KV store), which the
 * free setup avoids; the CDN cache already absorbs most repeat traffic.
 */
export class RateLimiter {
  private readonly hits = new Map<string, { count: number; windowStart: number }>();
  private readonly limit: number;
  private readonly windowMs: number;
  private readonly now: () => number;

  /**
   * @param limit Requests allowed per key in one window.
   * @param windowMs Window length in milliseconds.
   * @param now Clock in epoch milliseconds. Injectable for tests.
   */
  constructor(limit: number, windowMs: number, now: () => number = Date.now) {
    this.limit = limit;
    this.windowMs = windowMs;
    this.now = now;
  }

  /**
   * Records a request for `key`.
   * @returns True when the request is allowed. Rejected requests still count
   *   in the current window.
   */
  allow(key: string): boolean {
    const now = this.now();
    const entry = this.hits.get(key);
    // First request from this key, or its window has elapsed: start a new window.
    if (!entry || now - entry.windowStart >= this.windowMs) {
      this.hits.set(key, { count: 1, windowStart: now });
      this.prune(now);
      return true;
    }
    entry.count += 1;
    return entry.count <= this.limit;
  }

  /**
   * Drops expired windows so the map can't grow without bound. Only runs once
   * the map is large, to keep the common path cheap.
   */
  private prune(now: number): void {
    if (this.hits.size < 5000) return;
    for (const [key, entry] of this.hits) {
      if (now - entry.windowStart >= this.windowMs) this.hits.delete(key);
    }
  }
}
