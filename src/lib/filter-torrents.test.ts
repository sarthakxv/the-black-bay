import { describe, expect, it } from "vitest";
import type { TorrentSummary } from "./torrent-model";
import { filterTorrents, QUICK_FILTERS } from "./filter-torrents";

function row(name: string): TorrentSummary {
  const infoHash = "A".repeat(40);
  return {
    id: infoHash,
    name,
    infoHash,
    category: 207,
    seeders: 1,
    leechers: 0,
    sizeBytes: 1,
    addedUnix: 1,
  };
}

const catalog = [
  row("Dune.Part.Two.2024.1080p.BluRay.x265.HDR"),
  row("Dune.Part.Two.2024.720p.WEBRip.h264"),
  row("Some.Show.S01.2160p.WEBRip.HEVC"),
  row("Random Linux ISO"),
];

describe("QUICK_FILTERS", () => {
  it("exposes the quality and format tokens", () => {
    expect(QUICK_FILTERS).toEqual([
      "1080p",
      "2160p",
      "4K",
      "UHD",
      "x264",
      "h264",
      "x265",
      "h265",
      "WEBRip",
      "WEB-DL",
      "BDRip",
      "BluRay",
      "HDR",
      "HEVC",
    ]);
  });
});

describe("filterTorrents", () => {
  it("returns everything when the bar is empty", () => {
    expect(filterTorrents(catalog, "", [])).toEqual(catalog);
  });

  it("matches keyword tokens as case-insensitive substrings", () => {
    const result = filterTorrents(catalog, "dune 1080", []);
    expect(result.map((item) => item.name)).toEqual([
      "Dune.Part.Two.2024.1080p.BluRay.x265.HDR",
    ]);
  });

  it("requires every selected quick filter to appear in the name", () => {
    const result = filterTorrents(catalog, "", ["1080p", "x265"]);
    expect(result.map((item) => item.name)).toEqual([
      "Dune.Part.Two.2024.1080p.BluRay.x265.HDR",
    ]);
  });

  it("treats dotted codec names as the same token", () => {
    const dotted = [row("Movie.2024.1080p.H.264-GROUP")];
    expect(filterTorrents(dotted, "", ["h264"]).map((item) => item.name)).toEqual([
      "Movie.2024.1080p.H.264-GROUP",
    ]);
  });

  it("ANDs the keyword bar with selected quick filters", () => {
    const result = filterTorrents(catalog, "dune", ["WEBRip"]);
    expect(result.map((item) => item.name)).toEqual([
      "Dune.Part.Two.2024.720p.WEBRip.h264",
    ]);
  });
});
