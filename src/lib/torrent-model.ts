import { z } from "zod";
import { config } from "./config";

export interface TorrentSummary {
  id: string;
  name: string;
  infoHash: string;
  category: number;
  seeders: number;
  leechers: number;
  sizeBytes: number;
  addedUnix?: number;
}

export interface TorrentDetail extends TorrentSummary {
  descrHtml: string;
}

export const infoHashSchema = z.string().regex(/^[a-f0-9]{40}$/i);

export const torrentSummaryJsonSchema = z.object({
  id: infoHashSchema,
  name: z.string(),
  infoHash: infoHashSchema,
  category: z.number(),
  seeders: z.number(),
  leechers: z.number(),
  sizeBytes: z.number(),
  addedUnix: z.number().optional(),
});

export const torrentDetailJsonSchema = torrentSummaryJsonSchema.extend({
  descrHtml: z.string(),
});

export function parseTorrentId(raw: string | null): string | undefined {
  const parsed = infoHashSchema.safeParse(raw);
  return parsed.success ? parsed.data.toUpperCase() : undefined;
}

export function buildMagnetUri(
  torrent: Pick<TorrentSummary, "infoHash" | "name">,
  magnetTrackers: readonly string[] = config.magnetTrackers,
): string {
  // Manual encoding, not URLSearchParams: magnets conventionally use %20,
  // while URLSearchParams would emit '+' for spaces in dn.
  // xt is literal urn:btih:{hash}; dn and tr use encodeURIComponent.
  const trackers = magnetTrackers
    .map((tracker) => `&tr=${encodeURIComponent(tracker)}`)
    .join("");
  const displayName = encodeURIComponent(torrent.name.toWellFormed());
  return `magnet:?xt=urn:btih:${encodeURIComponent(torrent.infoHash)}&dn=${displayName}${trackers}`;
}
