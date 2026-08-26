import { z } from "zod";
import { TTLCache } from "./cache";
import { config } from "./config";
import { fetchJson } from "./http";
import { sanitizeDescription } from "./sanitize";
import { ALL_CATEGORY } from "./categories";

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

const unknownArraySchema = z.array(z.unknown());

const detailSchema = summarySchema.extend({ descr: z.string() });

type RawSummary = z.infer<typeof summarySchema>;

function toSummary(raw: RawSummary): TorrentSummary {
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

function isSentinelRow(summary: TorrentSummary): boolean {
  // Smoke test quirk #1: q.php returns a fake row instead of [] on no results.
  return summary.id === 0 || summary.name === "No results returned";
}

function requestOptions() {
  return { timeoutMs: config.apiTimeoutMs, retries: config.apiRetries };
}

const searchCache = new TTLCache<TorrentSummary[]>();
const topCache = new TTLCache<TorrentSummary[]>();
const detailCache = new TTLCache<TorrentDetail>();

export async function search(query: string, category: number = ALL_CATEGORY): Promise<TorrentSummary[]> {
  const key = `${query}:${category}`;
  return searchCache.withCache(key, config.cacheTtlListingsMs, async () => {
    const url = `${config.apibayBaseUrl}/q.php?q=${encodeURIComponent(query)}&cat=${category}`;
    const payload = await fetchJson(url, unknownArraySchema, requestOptions());
    return parseSummaries(payload).filter((row) => !isSentinelRow(row));
  });
}

export async function top100(category: number | "all" = "all"): Promise<TorrentSummary[]> {
  const key = `top:${category}`;
  return topCache.withCache(key, config.cacheTtlListingsMs, async () => {
    const url = `${config.apibayBaseUrl}/precompiled/data_top100_${category}.json`;
    const payload = await fetchJson(url, unknownArraySchema, requestOptions());
    return parseSummaries(payload);
  });
}

export async function details(id: number): Promise<TorrentDetail> {
  const key = `details:${id}`;
  return detailCache.withCache(key, config.cacheTtlDetailsMs, async () => {
    const url = `${config.apibayBaseUrl}/t.php?id=${id}`;
    const row = await fetchJson(url, detailSchema, requestOptions());
    const summary = toSummary(row);
    return { ...summary, descrHtml: sanitizeDescription(row.descr) };
  });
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
