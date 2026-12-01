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
  staleUntil: number;
  bytes: number;
}

const STALE_RETRY_MS = 30_000;
const MAX_INFLIGHT = 8;

export class TTLCache<V> {
  private store = new Map<string, Entry<V>>();
  private inflight = new Map<string, Promise<V>>();
  private bytes = 0;

  constructor(
    private now: () => number = Date.now,
    private limits = { entries: 128, bytes: 4 * 1024 * 1024, staleMs: 60 * 60 * 1_000 },
  ) {}

  get(key: string): CacheLookup<V> {
    const entry = this.store.get(key);
    if (!entry) return { hit: false, stale: false };
    const now = this.now();
    if (entry.staleUntil <= now) {
      this.delete(key);
      return { hit: false, stale: false };
    }
    this.store.delete(key);
    this.store.set(key, entry);
    if (entry.expiresAt > now) {
      return { hit: true, stale: false, value: entry.value };
    }
    return { hit: false, stale: true, value: entry.value };
  }

  set(key: string, value: V, ttlMs: number): void {
    this.delete(key);
    // Serialized UTF-16 size is an estimate. The entry count also bounds object overhead.
    const bytes = (key.length + (JSON.stringify(value)?.length ?? 0)) * 2;
    if (bytes > this.limits.bytes) return;

    const expiresAt = this.now() + ttlMs;
    this.store.set(key, { value, expiresAt, staleUntil: expiresAt + this.limits.staleMs, bytes });
    this.bytes += bytes;
    while (this.store.size > this.limits.entries || this.bytes > this.limits.bytes) {
      const oldest = this.store.keys().next().value;
      if (oldest === undefined) break;
      this.delete(oldest);
    }
  }

  private delete(key: string): void {
    const entry = this.store.get(key);
    if (!entry) return;
    this.bytes -= entry.bytes;
    this.store.delete(key);
  }

  /**
   * Returns the cached value on fresh hit; otherwise calls fetcher, caches,
   * and returns. If fetcher throws and an expired-but-present value exists,
   * serves that stale value instead of failing.
   */
  async withCache(
    key: string,
    ttlMs: number,
    fetcher: () => Promise<V>,
    canServeStale: (error: unknown) => boolean = () => true,
  ): Promise<V> {
    const cached = this.get(key);
    if (cached.hit) return cached.value as V;

    const pending = this.inflight.get(key);
    if (pending) return pending;
    if (this.inflight.size >= MAX_INFLIGHT) {
      if (cached.stale) return cached.value as V;
      throw new Error("Upstream request capacity reached");
    }

    const request = this.fetchAndStore(key, ttlMs, fetcher, canServeStale);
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
    fetcher: () => Promise<V>,
    canServeStale: (error: unknown) => boolean,
  ): Promise<V> {
    try {
      const fresh = await fetcher();
      this.set(key, fresh, ttlMs);
      return fresh;
    } catch (error) {
      const stale = this.store.get(key);
      const now = this.now();
      if (stale && stale.staleUntil > now && canServeStale(error)) {
        log.warn("upstream refresh failed; serving stale cache entry");
        stale.expiresAt = Math.min(now + STALE_RETRY_MS, stale.staleUntil);
        return stale.value;
      }
      this.delete(key);
      throw error;
    }
  }
}
