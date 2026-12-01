import { afterEach, describe, expect, it, vi } from "vitest";
import { buildMagnetUri, details, isTorrentNotFound, listingsFromPayload, search, top100, type TorrentSummary } from "./apibay";
import { parseTorrentId } from "./torrent-model";

vi.mock("./config", async (importOriginal) => {
  const original = await importOriginal<typeof import("./config")>();
  return { ...original, config: { ...original.config, torrentSource: "apibay" } };
});

// q.php shape: numeric fields as STRINGS (smoke test quirk #3)
const stringRow = {
  id: "59191690",
  name: "Ubuntu 24.04 LTS Desktop amd64.iso",
  info_hash: "9d86667f49f42712909c2888d346b37a17c44191",
  leechers: "12",
  seeders: "340",
  num_files: "1",
  size: "3654957056",
  username: "anonymous",
  added: "1785517204",
  status: "vip",
  category: "303",
  imdb: "none",
};

// t.php / precompiled shape: numeric fields as NUMBERS
const numericRow = {
  id: 83970962,
  info_hash: "9D86667F49F42712909C2888D346B37A17C44191",
  category: 207,
  name: "Spider-Man: Brand New Day 2026.1080p",
  status: "vip",
  num_files: 1,
  size: 3808117223,
  seeders: 5606,
  leechers: 12264,
  username: "Anonymous",
  added: 1785517204,
  imdb: "tt22084616",
};

const sentinelRow = {
  id: "0",
  name: "No results returned",
  info_hash: "0000000000000000000000000000000000000000",
  leechers: "0",
  seeders: "0",
  num_files: "0",
  size: "0",
  username: "",
  added: "0",
  status: "",
  category: "0",
  imdb: "none",
};

function stubFetchOnce(payload: unknown) {
  const fetchMock = vi.fn<(url: RequestInfo | URL) => Promise<Response>>(async () =>
    new Response(JSON.stringify(payload), {
      status: 200,
      headers: { "content-type": "application/json" },
    }),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("search", () => {
  it("normalizes string-typed q.php rows and drops the sentinel row", async () => {
    stubFetchOnce([stringRow, sentinelRow]);
    const results = await search("ubuntu");
    expect(results).toHaveLength(1);
    const first: TorrentSummary = results[0];
    expect(first.id).toBe(59191690);
    expect(first.infoHash).toBe("9D86667F49F42712909C2888D346B37A17C44191");
    expect(first.sizeBytes).toBe(3654957056);
    expect(first.status).toBe("vip");
  });

  it("encodes the query and category into the request URL", async () => {
    const fetchMock = stubFetchOnce([]);
    await search("star wars", 207);
    expect(fetchMock.mock.calls[0][0]).toContain("/q.php?q=star%20wars&cat=207");
  });

  it("caches identical queries across calls", async () => {
    // Unique query: module-level caches persist across tests in this file.
    const fetchMock = stubFetchOnce([]);
    await search("cache-probe");
    await search("cache-probe");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("treats a sentinel-only payload as an empty result set", async () => {
    stubFetchOnce([sentinelRow]);
    await expect(search("nothing-here")).resolves.toEqual([]);
  });

  it("keeps valid rows when one junk row fails schema", async () => {
    // Unique query: module-level caches persist across tests in this file.
    stubFetchOnce([{ junk: true }, stringRow]);
    const results = await search("junk-row-probe");
    expect(results).toHaveLength(1);
    expect(results[0].id).toBe(59191690);
  });
});

describe("listingsFromPayload", () => {
  it("normalizes precompiled rows without fetching", () => {
    const results = listingsFromPayload([numericRow]);
    expect(results).toHaveLength(1);
    expect(results[0].id).toBe(83970962);
    expect(results[0].infoHash).toBe("9D86667F49F42712909C2888D346B37A17C44191");
  });

  it("rejects non-array payloads", () => {
    expect(() => listingsFromPayload({ error: true })).toThrow();
  });

  it("distinguishes an empty sentinel from a listing with no usable rows", () => {
    expect(listingsFromPayload([{ id: "0" }])).toEqual([]);
    expect(() => listingsFromPayload([{ ...numericRow, info_hash: "invalid" }])).toThrow("Invalid torrent listing payload");
  });
});

describe("top100", () => {
  it("fetches the precompiled endpoint for a category", async () => {
    const fetchMock = stubFetchOnce([numericRow]);
    const results = await top100(207);
    expect(fetchMock.mock.calls[0][0]).toContain("/precompiled/data_top100_207.json");
    expect(results[0].seeders).toBe(5606);
  });

  it("defaults to the all-categories listing", async () => {
    const fetchMock = stubFetchOnce([]);
    await top100();
    expect(fetchMock.mock.calls[0][0]).toContain("/precompiled/data_top100_all.json");
  });
});

describe("details", () => {
  it("maps descr through the sanitizer", async () => {
    stubFetchOnce({
      ...numericRow,
      descr: '<p>About</p><script>alert(1)</script>',
    });
    const detail = await details(83970962);
    expect(detail.descrHtml).toBe("<p>About</p>");
    expect(detail.descrHtml).not.toContain("script");
  });

  it("requests t.php with the id", async () => {
    // Unique id: module-level caches persist across tests in this file.
    const fetchMock = stubFetchOnce({ ...numericRow, id: 12345678, descr: "x" });
    await details(12345678);
    expect(fetchMock.mock.calls[0][0]).toContain("/t.php?id=12345678");
  });

  it("accepts null imdb from t.php and omits it from the domain model", async () => {
    // Unique id: module-level caches persist across tests in this file.
    const nullImdbId = 98765432;
    stubFetchOnce({
      ...numericRow,
      id: nullImdbId,
      imdb: null,
      descr: "<p>Details</p>",
    });
    const detail = await details(nullImdbId);
    expect(detail.imdb).toBeUndefined();
    expect(detail.descrHtml).toBe("<p>Details</p>");
  });

  it.each([{ id: "0" }, { error: "Torrent not found" }])("recognizes a missing torrent payload %#", async (payload) => {
    stubFetchOnce(payload);
    const failure = await details(77777777).catch((error: unknown) => error);
    expect(isTorrentNotFound(failure)).toBe(true);
  });

  it("rejects details for a different torrent ID", async () => {
    stubFetchOnce({ ...numericRow, id: 77777777, descr: "fixture" });
    await expect(details(77777778)).rejects.toThrow("Upstream returned the wrong torrent");
  });
});

describe("parseTorrentId", () => {
  it("accepts a positive integer and rejects prefixes and unsafe integers", () => {
    expect(parseTorrentId("123")).toBe(123);
    for (const invalid of [null, "0", "-1", "12abc", "1e2", "123.0", "9007199254740992"]) {
      expect(parseTorrentId(invalid)).toBeUndefined();
    }
  });
});

describe("buildMagnetUri", () => {
  it("builds a magnet with xt, dn, and default trackers", () => {
    const magnet = buildMagnetUri({ infoHash: "ABC123", name: "Some Torrent (2026)" });
    expect(magnet.startsWith("magnet:?")).toBe(true);
    expect(magnet).toContain("xt=urn:btih:ABC123");
    expect(magnet).toContain("dn=Some%20Torrent%20(2026)");
    expect((magnet.match(/&tr=/g) ?? []).length).toBeGreaterThanOrEqual(3);
  });
});
