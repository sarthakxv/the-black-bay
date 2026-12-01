import { logger } from "./logger";

const log = logger.child("cache");

export interface CacheLookup<V> {
  hit: boolean;
  /** true when the entry exists but is past its TTL */
  stale: boolean;
  value?: V;
}

interface Entry<V> {
  value: V;
  expiresAt: number;
}

export class TTLCache<V> {
  private store = new Map<string, Entry<V>>();
  private inflight = new Map<string, Promise<V>>();

  constructor(private now: () => number = Date.now) {}

  get(key: string): CacheLookup<V> {
    const entry = this.store.get(key);
    if (!entry) return { hit: false, stale: false };
    if (entry.expiresAt > this.now()) {
      return { hit: true, stale: false, value: entry.value };
    }
    return { hit: false, stale: true, value: entry.value };
  }

  set(key: string, value: V, ttlMs: number): void {
    this.store.set(key, { value, expiresAt: this.now() + ttlMs });
  }

  /**
   * Returns the cached value on fresh hit; otherwise calls fetcher, caches,
   * and returns. If fetcher throws and an expired-but-present value exists,
   * serves that stale value instead of failing.
   */
  async withCache(key: string, ttlMs: number, fetcher: () => Promise<V>): Promise<V> {
    const cached = this.get(key);
    if (cached.hit) return cached.value as V;

    const pending = this.inflight.get(key);
    if (pending) return pending;

    const request = this.fetchAndStore(key, ttlMs, cached, fetcher);
    this.inflight.set(key, request);
    try {
      return await request;
    } finally {
      if (this.inflight.get(key) === request) this.inflight.delete(key);
    }
  }

  private async fetchAndStore(
    key: string,
    ttlMs: number,
    cached: CacheLookup<V>,
    fetcher: () => Promise<V>,
  ): Promise<V> {
    try {
      const fresh = await fetcher();
      this.set(key, fresh, ttlMs);
      return fresh;
    } catch (error) {
      if (cached.stale) {
        log.warn(`fetcher failed for ${key}; serving stale cache entry`, error);
        // Short retry TTL so stale fallbacks do not re-hit upstream every request.
        this.set(key, cached.value as V, 30_000);
        return cached.value as V;
      }
      throw error;
    }
  }
}
