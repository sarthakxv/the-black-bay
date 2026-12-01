import type { TorrentSummary } from "./torrent-model";

export type TorrentSortKey = "size" | "seeders";
export type TorrentSortDirection = "asc" | "desc";

export interface TorrentSort {
  key: TorrentSortKey;
  direction: TorrentSortDirection;
}

export const DEFAULT_TORRENT_SORT: TorrentSort = {
  key: "seeders",
  direction: "desc",
};

export function toggleTorrentSort(
  current: TorrentSort,
  key: TorrentSortKey,
): TorrentSort {
  if (current.key !== key) return { key, direction: "desc" };
  return { key, direction: current.direction === "desc" ? "asc" : "desc" };
}

export function sortTorrents(
  torrents: readonly TorrentSummary[],
  sort: TorrentSort,
): TorrentSummary[] {
  return torrents
    .map((torrent, index) => ({ torrent, index }))
    .sort((a, b) => {
      const result = sort.key === "size"
        ? a.torrent.sizeBytes - b.torrent.sizeBytes
        : a.torrent.seeders - b.torrent.seeders;
      return (sort.direction === "asc" ? result : -result) || a.index - b.index;
    })
    .map(({ torrent }) => torrent);
}
