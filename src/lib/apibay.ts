import { TTLCache } from "./cache";
import { config } from "./config";
import { fetchJson } from "./http";
import { sanitizeDescription } from "./sanitize";
import { ALL_CATEGORY } from "./categories";
import {
  detailSchema,
  isSentinelRow,
  listingPayloadSchema,
  listingsFromPayload,
  toSummary,
  type TorrentDetail,
  type TorrentSummary,
} from "./torrent-model";

export type { TorrentDetail, TorrentSummary } from "./torrent-model";
export {
  buildMagnetUri,
  listingsFromPayload,
  torrentDetailJsonSchema,
  torrentSummaryJsonSchema,
} from "./torrent-model";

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
    const payload = await fetchJson(url, listingPayloadSchema, requestOptions());
    return listingsFromPayload(payload).filter((row) => !isSentinelRow(row));
  });
}

export async function top100(category: number | "all" = "all"): Promise<TorrentSummary[]> {
  const key = `top:${category}`;
  return topCache.withCache(key, config.cacheTtlListingsMs, async () => {
    const url = `${config.apibayBaseUrl}/precompiled/data_top100_${category}.json`;
    const payload = await fetchJson(url, listingPayloadSchema, requestOptions());
    return listingsFromPayload(payload);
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
