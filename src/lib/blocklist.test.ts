import { NextRequest } from "next/server";
import { afterEach, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.resetModules();
});

it("removes blocked hashes before ranking and caching and denies detail and file requests", async () => {
  const hash = "ab".repeat(20);
  vi.stubEnv("BLOCKED_INFO_HASHES", ` ${"0".repeat(40)}, \n${hash.toUpperCase()}`);
  const { search, top100, details } = await import("./knaben");
  const { POST } = await import("../app/api/torrents/videos/route");
  const row = { title: "Example", categoryId: [4004000] };
  const fetch = vi.fn(async () => Response.json({ hits: [
    { ...row, hash },
    ...Array.from({ length: 100 }, (_, i) => ({ ...row, hash: i.toString(16).padStart(40, "f") })),
  ] }));
  vi.stubGlobal("fetch", fetch);
  const results = await search("example");
  expect(results).toHaveLength(100);
  expect(results.some(item => item.id === hash.toUpperCase())).toBe(false);
  expect(await top100()).toEqual(results);
  expect(await search("example")).toEqual(results);
  await expect(details(hash.toUpperCase())).rejects.toMatchObject({ status: 404 });
  const response = await POST(new NextRequest("https://example.org/api/torrents/videos", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: hash }),
  }));
  expect(response.status).toBe(404);
  expect(fetch).toHaveBeenCalledTimes(2);
});

it("rejects malformed entries instead of silently skipping a block", async () => {
  vi.stubEnv("BLOCKED_INFO_HASHES", "typo");
  await expect(import("./blocklist")).rejects.toThrow("BLOCKED_INFO_HASHES");
});
