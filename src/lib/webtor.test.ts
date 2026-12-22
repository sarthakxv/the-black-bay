import { afterEach, describe, expect, it, vi } from "vitest";
import { lookupTorrentFiles } from "./webtor";

const hash = "08ADA5A7A6183AAE1E09D831DF6748D566095A10";
const baseUrl = "http://localhost:8080";

afterEach(() => vi.unstubAllGlobals());

describe("lookupTorrentFiles", () => {
  it("classifies files and preserves full paths across listing pages", async () => {
    const fetch = vi.fn()
      .mockResolvedValueOnce(Response.json({ id: hash.toLowerCase() }))
      .mockResolvedValueOnce(Response.json({ items_count: 5, items: [
        { type: "file", media_format: "image", path: "/Series/poster.jpg", size: 3_072 },
        { type: "file", media_format: "video", path: "/Series/Episode 01.mkv", size: 100_000_000 },
      ] }))
      .mockResolvedValueOnce(Response.json({ items_count: 5, items: [
        { type: "file", path: "/Series/notes.txt", size: 0 },
        { type: "file", media_format: "video", path: "/Extras/Episode 01.mkv" },
        { type: "directory", path: "/Extras" },
      ] }));
    vi.stubGlobal("fetch", fetch);

    await expect(lookupTorrentFiles(baseUrl, "test-key", hash)).resolves.toEqual([
      { path: "/Series/poster.jpg", kind: "image", sizeBytes: 3_072 },
      { path: "/Series/Episode 01.mkv", kind: "video", sizeBytes: 100_000_000 },
      { path: "/Series/notes.txt", kind: "other", sizeBytes: 0 },
      { path: "/Extras/Episode 01.mkv", kind: "video", sizeBytes: null },
    ]);
    expect(fetch).toHaveBeenNthCalledWith(1, `${baseUrl}/api/v1/resource/`, expect.objectContaining({
      method: "POST",
      headers: expect.objectContaining({ Authorization: "Bearer test-key" }),
      body: expect.stringContaining(`magnet:?xt=urn:btih:${hash.toLowerCase()}`),
    }));
    expect(fetch.mock.calls[2][0]).toContain("offset=2");
  });

  it.each([
    ["video", "/Film.mp4", "video"],
    ["audio", "/Track.mp3", "audio"],
    [undefined, "/Film.mp4.exe", "executable"],
    ["video", "/TV release.EXE", "executable"],
  ])("classifies a single %s file with one API call", async (mediaFormat, path, kind) => {
    const fetch = vi.fn().mockResolvedValue(Response.json({ id: hash, file: { type: "file", media_format: mediaFormat, path, size: 10_240 } }));
    vi.stubGlobal("fetch", fetch);
    await expect(lookupTorrentFiles(baseUrl, "test-key", hash)).resolves.toEqual([{ path, kind, sizeBytes: 10_240 }]);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("reports a Webtor failure instead of returning an empty video list", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 503 })));
    await expect(lookupTorrentFiles(baseUrl, "test-key", hash)).rejects.toThrow("HTTP 503");
  });
});

it("shares one 20-second deadline across resource and listing calls", async () => {
  const controller = new AbortController();
  const timeout = vi.spyOn(AbortSignal, "timeout").mockReturnValue(controller.signal);
  const fetch = vi.fn()
    .mockResolvedValueOnce(Response.json({ id: hash }))
    .mockImplementationOnce(async () => {
      controller.abort();
      throw controller.signal.reason;
    });
  vi.stubGlobal("fetch", fetch);
  try {
    await expect(lookupTorrentFiles(baseUrl, "test-key", hash)).rejects.toThrow("Webtor lookup timed out");
    expect(timeout).toHaveBeenCalledExactlyOnceWith(20_000);
    expect(fetch).toHaveBeenCalledTimes(2);
    for (const [, options] of fetch.mock.calls) expect(options.signal).toBe(controller.signal);
  } finally {
    timeout.mockRestore();
  }
});
