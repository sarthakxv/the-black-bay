import { NextRequest } from "next/server";
import { afterEach, expect, it, vi } from "vitest";
import { GET as getTorrentDetail } from "../app/api/torrents/detail/route";
import { details, search, top100 } from "./knaben";
import { buildMagnetUri, parseTorrentId, torrentDetailJsonSchema, torrentSummaryJsonSchema } from "./torrent-model";

const hash = "9d86667f49f42712909c2888d346b37a17c44191";
const hit = {
  hash,
  title: "Ubuntu Desktop",
  categoryId: [4000000, 4004000],
  seeders: 10,
  peers: 3,
  bytes: 5000,
  date: "2026-07-01T12:00:00+00:00",
};

function stubHits(hits: unknown[]) {
  const fetchMock = vi.fn<(url: string) => Promise<Response>>(async () => Response.json({ hits }));
  vi.stubGlobal("fetch", fetchMock);
  return { fetchMock, requestedUrl: () => new URL(fetchMock.mock.calls[0][0]) };
}

afterEach(() => vi.unstubAllGlobals());

it("searches the mapped category and serves one row per usable info hash", async () => {
  const { requestedUrl } = stubHits([hit, { ...hit, hash: hash.toUpperCase() }, { ...hit, hash: null }, {}]);
  const results = await search("Ubuntu & Linux", 303);
  expect(requestedUrl().origin + requestedUrl().pathname).toBe("https://api.knaben.org/v2/search");
  expect(requestedUrl().searchParams.get("q")).toBe("Ubuntu & Linux");
  expect(requestedUrl().searchParams.get("c")).toBe("4004000");
  expect(results).toHaveLength(1);
  expect(torrentSummaryJsonSchema.parse(results[0])).toMatchObject({ id: hash.toUpperCase(), category: 303, sizeBytes: 5000 });
});

it.each([["all", null], [201, "3000000"]] as const)("browses Top 100 for %s in seeder order", async (category, upstreamCategory) => {
  const hits = Array.from({ length: 101 }, (_, i) => ({
    ...hit, hash: i.toString(16).padStart(40, "f"), seeders: 101 - i,
  }));
  const { requestedUrl } = stubHits(hits);
  const results = await top100(category);
  expect(requestedUrl().pathname).toBe("/v2/browse");
  expect(requestedUrl().searchParams.get("q")).toBeNull();
  expect(requestedUrl().searchParams.get("c")).toBe(upstreamCategory);
  expect(requestedUrl().searchParams.get("o")).toBe("seeders");
  expect(results.map((row) => row.seeders)).toEqual(hits.slice(0, 100).map((row) => row.seeders));
});

it("loads a standalone hash detail and sanitizes its HTML", async () => {
  const { requestedUrl } = stubHits([
    { ...hit, hash: "f".repeat(40) },
    { ...hit, description: "<p>About</p><script>alert(1)</script>" },
  ]);
  const id = parseTorrentId(hash)!;
  const detail = torrentDetailJsonSchema.parse(await details(id));
  expect(id).toBe(hash.toUpperCase());
  expect(requestedUrl().searchParams.get("q")).toBe(id);
  expect(requestedUrl().searchParams.get("sf")).toBe("hash");
  expect(detail).toMatchObject({ id, descrHtml: "<p>About</p>" });
  expect(buildMagnetUri(detail, ["udp://tracker.example:1337/announce"])).toBe(
    `magnet:?xt=urn:btih:${id}&dn=Ubuntu%20Desktop&tr=udp%3A%2F%2Ftracker.example%3A1337%2Fannounce`,
  );
});

it("returns not found if there is no exact info hash match", async () => {
  stubHits([hit]);
  await expect(details("A".repeat(40))).rejects.toMatchObject({ status: 404 });
});

it("rejects old numeric detail IDs before querying upstream", async () => {
  const { fetchMock } = stubHits([hit]);
  const response = await getTorrentDetail(new NextRequest("http://localhost/api/torrents/detail?id=123456"));
  expect(response.status).toBe(400);
  expect(fetchMock).not.toHaveBeenCalled();
});

it("caches identical Knaben searches", async () => {
  const { fetchMock } = stubHits([]);
  await search("cache-probe");
  await search("cache-probe");
  expect(fetchMock).toHaveBeenCalledTimes(1);
});
