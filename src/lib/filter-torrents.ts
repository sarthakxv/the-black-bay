import type { TorrentSummary } from "./torrent-model";

export const QUICK_FILTERS = [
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
] as const;

export type QuickFilter = (typeof QUICK_FILTERS)[number];

function normalize(value: string): string {
  return value.toLowerCase().replace(/[.\-_]/g, "");
}

export function filterTorrents(
  torrents: TorrentSummary[],
  keyword: string,
  tags: readonly string[],
): TorrentSummary[] {
  const tokens = keyword.trim().split(/\s+/).filter(Boolean).map(normalize);
  const selected = tags.reduce<string[]>((items, tag) => {
    const normalized = normalize(tag);
    if (normalized) items.push(normalized);
    return items;
  }, []);
  if (tokens.length === 0 && selected.length === 0) return torrents;

  return torrents.filter((torrent) => {
    const haystack = normalize(torrent.name);
    return tokens.every((token) => haystack.includes(token))
      && selected.every((tag) => haystack.includes(tag));
  });
}
