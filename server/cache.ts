/**
 * In-memory response cache for the search service (`server/searchService.ts`).
 *
 * This is the server-side layer of the caching strategy: the CDN
 * (`Cache-Control` set in `server/handler.ts`) absorbs most repeat traffic,
 * and this cache catches repeats that reach a warm function instance, so they
 * don't spend provider quota again.
 */

/** One cached value with its absolute expiry time (epoch milliseconds). */
interface Entry<V> {
  value: V;
  expiresAt: number;
}

/**
 * Small in-memory TTL + LRU cache. On Vercel it lives only as long as a warm
 * function instance, so it complements (not replaces) the CDN cache headers.
 *
 * LRU order relies on `Map` iteration order (insertion order): the first key
 * is always the least recently used one.
 *
 * @typeParam V Type of the cached values.
 */
export class TtlCache<V> {
  private readonly entries = new Map<string, Entry<V>>();
  private readonly maxEntries: number;
  private readonly now: () => number;

  /**
   * @param maxEntries Maximum number of entries kept; the least recently used
   *   entry is evicted beyond this.
   * @param now Clock in epoch milliseconds. Injectable so tests can control time.
   */
  constructor(maxEntries: number, now: () => number = Date.now) {
    // Explicit assignments instead of constructor parameter properties:
    // `erasableSyntaxOnly` in the tsconfig forbids the latter.
    this.maxEntries = maxEntries;
    this.now = now;
  }

  /**
   * Returns the cached value, or `undefined` when missing or expired.
   * Expired entries are deleted lazily here; a hit marks the entry as most
   * recently used.
   */
  get(key: string): V | undefined {
    const entry = this.entries.get(key);
    if (!entry) return undefined;
    if (entry.expiresAt <= this.now()) {
      this.entries.delete(key);
      return undefined;
    }
    // Refresh recency: Map keeps insertion order, so re-insert at the end.
    this.entries.delete(key);
    this.entries.set(key, entry);
    return entry.value;
  }

  /**
   * Stores a value for `ttlMs` milliseconds, replacing any previous entry for
   * the key, then evicts least recently used entries over `maxEntries`.
   */
  set(key: string, value: V, ttlMs: number): void {
    // Delete first so an overwritten key moves to the most recent position.
    this.entries.delete(key);
    this.entries.set(key, { value, expiresAt: this.now() + ttlMs });
    while (this.entries.size > this.maxEntries) {
      // The first key in iteration order is the least recently used.
      const oldest = this.entries.keys().next().value;
      if (oldest === undefined) break;
      this.entries.delete(oldest);
    }
  }

  /** Removes every entry. */
  clear(): void {
    this.entries.clear();
  }
}
