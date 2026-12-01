import { describe, expect, it } from "vitest";
import { TTLCache } from "./cache";

function mockClock() {
  let now = 1_000_000;
  return {
    now: () => now,
    advance: (ms: number) => {
      now += ms;
    },
  };
}

describe("TTLCache", () => {
  it("misses on unknown keys", () => {
    const cache = new TTLCache<string>(mockClock().now);
    expect(cache.get("k")).toEqual({ hit: false, stale: false });
  });

  it("hits fresh entries before expiry", () => {
    const clock = mockClock();
    const cache = new TTLCache<string>(clock.now);
    cache.set("k", "v", 100);
    clock.advance(99);
    expect(cache.get("k")).toEqual({ hit: true, stale: false, value: "v" });
  });

  it("reports expired entries as stale but still readable", () => {
    const clock = mockClock();
    const cache = new TTLCache<string>(clock.now);
    cache.set("k", "v", 100);
    clock.advance(101);
    expect(cache.get("k")).toEqual({ hit: false, stale: true, value: "v" });
  });

  it("withCache returns fresh values without calling the fetcher on hit", async () => {
    const clock = mockClock();
    const cache = new TTLCache<string>(clock.now);
    let calls = 0;
    const fetcher = async () => {
      calls += 1;
      return "fresh";
    };

    await cache.withCache("k", 100, fetcher);
    const second = await cache.withCache("k", 100, fetcher);

    expect(calls).toBe(1);
    expect(second).toBe("fresh");
  });

  it("withCache serves stale value when the fetcher fails after expiry", async () => {
    const clock = mockClock();
    const cache = new TTLCache<string>(clock.now);
    await cache.withCache("k", 100, async () => "old");
    clock.advance(200);

    const served = await cache.withCache("k", 100, async () => {
      throw new Error("upstream down");
    });

    expect(served).toBe("old");
  });

  it("withCache does not re-hit the fetcher within the stale retry TTL", async () => {
    const clock = mockClock();
    const cache = new TTLCache<string>(clock.now);
    await cache.withCache("k", 100, async () => "old");
    clock.advance(200);

    let calls = 0;
    const failing = async () => {
      calls += 1;
      throw new Error("upstream down");
    };

    await cache.withCache("k", 100, failing);
    clock.advance(29_999);
    const second = await cache.withCache("k", 100, failing);

    expect(calls).toBe(1);
    expect(second).toBe("old");
  });

  it("expires stale entries even when refresh failures extend the retry window", async () => {
    const clock = mockClock();
    const cache = new TTLCache<string>(clock.now, { entries: 2, bytes: 100, staleMs: 500 });
    const failing = async () => { throw new Error("upstream down"); };
    cache.set("k", "old", 100);
    clock.advance(200);
    await expect(cache.withCache("k", 100, failing)).resolves.toBe("old");
    clock.advance(400);
    await expect(cache.withCache("k", 100, failing)).rejects.toThrow("upstream down");
  });

  it("evicts the least recently used entry at the entry limit", () => {
    const cache = new TTLCache<string>(mockClock().now, { entries: 2, bytes: 100, staleMs: 500 });
    cache.set("a", "first", 100);
    cache.set("b", "second", 100);
    cache.get("a");
    cache.set("c", "third", 100);

    expect(cache.get("a").hit).toBe(true);
    expect(cache.get("b").hit).toBe(false);
    expect(cache.get("c").hit).toBe(true);
  });

  it("bounds the total size and skips values too large to cache", () => {
    const cache = new TTLCache<string>(mockClock().now, { entries: 10, bytes: 40, staleMs: 500 });
    cache.set("a", "0123456789", 100);
    cache.set("b", "0123456789", 100);
    cache.set("c", "x".repeat(40), 100);

    expect(cache.get("a").hit).toBe(false);
    expect(cache.get("b").hit).toBe(true);
    expect(cache.get("c").hit).toBe(false);
  });

  it("clears stale entries when a refresh failure rules out serving stale data", async () => {
    const clock = mockClock();
    const cache = new TTLCache<string>(clock.now);
    cache.set("k", "removed torrent", 100);
    clock.advance(100);

    const failure = new Error("not found");
    await expect(cache.withCache("k", 100, async () => { throw failure; }, () => false)).rejects.toBe(failure);
    expect(cache.get("k")).toEqual({ hit: false, stale: false });
  });

  it("withCache rethrows when there is nothing stale to fall back on", async () => {
    const cache = new TTLCache<string>(mockClock().now);
    await expect(cache.withCache("k", 100, async () => {
      throw new Error("boom");
    })).rejects.toThrow("boom");
  });

  it("withCache coalesces concurrent misses for the same key into one fetch", async () => {
    const cache = new TTLCache<string>(mockClock().now);
    let calls = 0;
    let release!: (value: string) => void;
    const fetcher = () =>
      new Promise<string>((resolve) => {
        calls += 1;
        release = resolve;
      });

    const first = cache.withCache("k", 100, fetcher);
    const second = cache.withCache("k", 100, fetcher);
    expect(calls).toBe(1);

    release("fresh");
    await expect(Promise.all([first, second])).resolves.toEqual(["fresh", "fresh"]);
    expect(calls).toBe(1);
  });
});
