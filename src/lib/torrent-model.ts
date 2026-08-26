import { z } from "zod";
import { config } from "./config";

export interface TorrentSummary {
  id: number;
  name: string;
  infoHash: string;
  category: number;
  seeders: number;
  leechers: number;
  sizeBytes: number;
  numFiles: number;
  addedUnix: number;
  username: string;
  status?: string;
  imdb?: string;
}

export interface TorrentDetail extends TorrentSummary {
  descrHtml: string;
}

export const torrentSummaryJsonSchema = z.object({
  id: z.number(),
  name: z.string(),
  infoHash: z.string(),
  category: z.number(),
  seeders: z.number(),
  leechers: z.number(),
  sizeBytes: z.number(),
  numFiles: z.number(),
  addedUnix: z.number(),
  username: z.string(),
  status: z.string().optional(),
  imdb: z.string().optional(),
});

export const torrentDetailJsonSchema = torrentSummaryJsonSchema.extend({
  descrHtml: z.string(),
});

export const listingPayloadSchema = z.array(z.unknown());

// One coercion-based schema absorbs both upstream type profiles:
// q.php sends numeric fields as strings, t.php/precompiled send real numbers.
const summarySchema = z.object({
  id: z.coerce.number(),
  name: z.string(),
  info_hash: z.string(),
  category: z.coerce.number(),
  seeders: z.coerce.number(),
  leechers: z.coerce.number(),
  size: z.coerce.number(),
  num_files: z.coerce.number(),
  added: z.coerce.number(),
  username: z.string(),
  status: z.string().optional(),
  imdb: z.string().nullish(),
});

export const detailSchema = summarySchema.extend({ descr: z.string() });

type RawSummary = z.infer<typeof summarySchema>;

export function toSummary(raw: RawSummary): TorrentSummary {
  return {
    id: raw.id,
    name: raw.name,
    infoHash: raw.info_hash.toUpperCase(),
    category: raw.category,
    seeders: raw.seeders,
    leechers: raw.leechers,
    sizeBytes: raw.size,
    numFiles: raw.num_files,
    addedUnix: raw.added,
    username: raw.username,
    status: raw.status === "" ? undefined : raw.status,
    imdb: raw.imdb && raw.imdb !== "none" ? raw.imdb : undefined,
  };
}

function parseSummaries(payload: unknown[]): TorrentSummary[] {
  // Per-row safeParse: one malformed upstream row must not destroy the listing.
  const summaries: TorrentSummary[] = [];
  for (const item of payload) {
    const parsed = summarySchema.safeParse(item);
    if (parsed.success) summaries.push(toSummary(parsed.data));
  }
  return summaries;
}

/** Normalize a raw apibay listing array. Used by the browser fallback when CORS allows precompiled JSON. */
export function listingsFromPayload(payload: unknown): TorrentSummary[] {
  return parseSummaries(listingPayloadSchema.parse(payload));
}

export function isSentinelRow(summary: TorrentSummary): boolean {
  // Smoke test quirk #1: q.php returns a fake row instead of [] on no results.
  return summary.id === 0 || summary.name === "No results returned";
}

export function buildMagnetUri(torrent: Pick<TorrentSummary, "infoHash" | "name">): string {
  // Manual encoding, not URLSearchParams: magnets conventionally use %20,
  // while URLSearchParams would emit '+' for spaces in dn.
  // xt is literal urn:btih:{hash}; dn and tr use encodeURIComponent.
  const trackers = config.magnetTrackers
    .map((tracker) => `&tr=${encodeURIComponent(tracker)}`)
    .join("");
  return `magnet:?xt=urn:btih:${torrent.infoHash}&dn=${encodeURIComponent(torrent.name)}${trackers}`;
}
