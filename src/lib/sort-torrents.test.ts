import { describe, expect, it } from "vitest";
import type { TorrentSummary } from "./torrent-model";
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
  const infoHash = String(id).padStart(40, "0");
  return {
    id: infoHash,
    name: `Torrent ${id}`,
    infoHash,
    category: 100,
    seeders,
    leechers: 0,
    sizeBytes,
    addedUnix: 0,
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
    expect(sortTorrents(torrents, DEFAULT_TORRENT_SORT)).toEqual([torrents[1], torrents[2], torrents[0]]);
    expect(sortTorrents(torrents, { key: "seeders", direction: "asc" })).toEqual([torrents[0], torrents[2], torrents[1]]);
  });

  it("sorts sizeBytes numerically in either direction", () => {
    expect(sortTorrents(torrents, { key: "size", direction: "desc" })).toEqual([torrents[0], torrents[2], torrents[1]]);
    expect(sortTorrents(torrents, { key: "size", direction: "asc" })).toEqual([torrents[1], torrents[2], torrents[0]]);
  });

  it("preserves source order for ties without mutating the input", () => {
    const tied = [torrent(1, 100, 10), torrent(2, 200, 10), torrent(3, 300, 10)];
    const original = [...tied];

    expect(sortTorrents(tied, DEFAULT_TORRENT_SORT)).toEqual(original);
    expect(tied).toEqual(original);
  });
});
