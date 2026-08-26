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
  imdb: z.string().optional(),
});

const summaryArraySchema = z.array(summarySchema);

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
    const rows = await fetchJson(url, summaryArraySchema, requestOptions());
    return rows.map(toSummary).filter((row) => !isSentinelRow(row));
  });
}

export async function top100(category: number | "all" = "all"): Promise<TorrentSummary[]> {
  const key = `top:${category}`;
  return topCache.withCache(key, config.cacheTtlListingsMs, async () => {
    const url = `${config.apibayBaseUrl}/precompiled/data_top100_${category}.json`;
    const rows = await fetchJson(url, summaryArraySchema, requestOptions());
    return rows.map(toSummary);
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
  // Tests require xt URN encoding via encodeURIComponent (colons as %3A).
  const trackers = config.magnetTrackers
    .map((tracker) => `&tr=${encodeURIComponent(tracker)}`)
    .join("");
  return `magnet:?xt=${encodeURIComponent(`urn:btih:${torrent.infoHash}`)}&dn=${encodeURIComponent(torrent.name)}${trackers}`;
}
