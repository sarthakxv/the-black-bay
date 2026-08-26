import { describe, expect, it } from "vitest";
import type { TorrentSummary } from "./apibay";
import {
  DEFAULT_TORRENT_SORT,
  sortTorrents,
  toggleTorrentSort,
  type TorrentSort,
} from "./sort-torrents";

function torrent(
  id: number,
  sizeBytes: number,
  seeders: number,
): TorrentSummary {
  return {
    id,
    name: `Torrent ${id}`,
    infoHash: `HASH${id}`,
    category: 100,
    seeders,
    leechers: 0,
    sizeBytes,
    numFiles: 1,
    addedUnix: 0,
    username: "tester",
  };
}

describe("toggleTorrentSort", () => {
  it("defaults to seeders descending", () => {
    expect(DEFAULT_TORRENT_SORT).toEqual({ key: "seeders", direction: "desc" });
  });

  it("toggles the active key between descending and ascending", () => {
    const ascending = toggleTorrentSort(DEFAULT_TORRENT_SORT, "seeders");
    expect(ascending).toEqual({ key: "seeders", direction: "asc" });
    expect(toggleTorrentSort(ascending, "seeders")).toEqual(DEFAULT_TORRENT_SORT);
  });

  it("starts a newly selected key in descending order", () => {
    const current: TorrentSort = { key: "seeders", direction: "asc" };
    expect(toggleTorrentSort(current, "size")).toEqual({ key: "size", direction: "desc" });
  });
});

describe("sortTorrents", () => {
  const torrents = [
    torrent(1, 500, 10),
    torrent(2, 100, 30),
    torrent(3, 300, 20),
  ];

  it("sorts seeders numerically in either direction", () => {
    expect(sortTorrents(torrents, DEFAULT_TORRENT_SORT).map(({ id }) => id)).toEqual([2, 3, 1]);
    expect(sortTorrents(torrents, { key: "seeders", direction: "asc" }).map(({ id }) => id)).toEqual([1, 3, 2]);
  });

  it("sorts sizeBytes numerically in either direction", () => {
    expect(sortTorrents(torrents, { key: "size", direction: "desc" }).map(({ id }) => id)).toEqual([1, 3, 2]);
    expect(sortTorrents(torrents, { key: "size", direction: "asc" }).map(({ id }) => id)).toEqual([2, 3, 1]);
  });

  it("preserves source order for ties without mutating the input", () => {
    const tied = [torrent(1, 100, 10), torrent(2, 200, 10), torrent(3, 300, 10)];
    const original = [...tied];

    expect(sortTorrents(tied, DEFAULT_TORRENT_SORT).map(({ id }) => id)).toEqual([1, 2, 3]);
    expect(tied).toEqual(original);
  });
});
