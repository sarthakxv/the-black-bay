import { NextRequest } from "next/server";
import { afterEach, expect, it, vi } from "vitest";
import { GET as search } from "../app/api/torrents/search/route";
import { GET as top } from "../app/api/torrents/top/route";
import { GET as detail } from "../app/api/torrents/detail/route";
import { POST as files } from "../app/api/torrents/videos/route";
import { torrentFiles } from "./webtor";

vi.mock("./webtor", () => ({
  webtorPlaybackUrl: "https://example.org",
  torrentFiles: vi.fn(async () => []),
}));

const hash = "c".repeat(40);
const restricted = { hash, title: "Restricted", categoryId: [4004000, 5001000] };
const ordinary = { hash: "b".repeat(40), title: "Ordinary", categoryId: [4004000] };

function request(path: string, cookie = "") {
  return new NextRequest("https://example.org/" + path, {
    headers: { cookie, "Content-Type": "application/json" },
    ...(path === "videos" && { method: "POST", body: JSON.stringify({ id: hash }) }),
  });
}

afterEach(() => vi.unstubAllGlobals());

it.each(["", "tbb-adult=off", "tbb-adult=1"])("requires an explicit preference for adult categories (%s)", async cookie => {
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  expect((await search(request("search?q=test&cat=501", cookie))).status).toBe(403);
  expect((await top(request("top?category=500", cookie))).status).toBe(403);
  expect(fetch).not.toHaveBeenCalled();
});

it("keeps mixed and duplicate adult hashes out of general results even after opt-in", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => Response.json({
    hits: [ordinary, { ...ordinary, hash }, restricted, { ...ordinary, hash }],
  })));
  for (const response of [await search(request("search?q=all")), await top(request("top", "tbb-adult=on"))]) {
    expect(await response.json()).toMatchObject([{ name: "Ordinary" }]);
    expect(response.headers.get("cache-control")).toContain("no-store");
  }
});

it("separates cached details and denies file access after opt-out", async () => {
  const fetch = vi.fn(async (url: string) => {
    expect(new URL(url).searchParams.get("sf")).toBe("hash");
    return Response.json({ hits: [restricted] });
  });
  vi.stubGlobal("fetch", fetch);
  const path = "detail?id=" + hash;
  expect((await detail(request(path, "tbb-adult=on"))).status).toBe(200);
  expect((await files(request("videos", "tbb-adult=on"))).status).toBe(200);
  expect((await detail(request(path))).status).toBe(404);
  expect((await files(request("videos"))).status).toBe(404);
  expect(torrentFiles).toHaveBeenCalledTimes(1);
  expect(fetch.mock.calls.map(([url]) => new URL(url).searchParams.has("xxx"))).toEqual([true, true, false, false]);
});
