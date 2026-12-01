import type { ZodType } from "zod";
import { TTLCache } from "./cache";
import { config } from "./config";
import { ApiError, fetchJson } from "./http";
import { sanitizeDescription } from "./sanitize";
import { ALL_CATEGORY } from "./categories";
import {
  detailPayloadSchema,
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

let cooldown: ApiError | undefined;

async function request<T>(path: string, schema: ZodType<T>): Promise<T> {
  if (cooldown?.retryAt && cooldown.retryAt > Date.now()) throw cooldown;
  try {
    return await fetchJson(`${config.apibayBaseUrl}${path}`, schema, {
      timeoutMs: config.apiTimeoutMs,
      retries: config.apiRetries,
    });
  } catch (error) {
    if (error instanceof ApiError && (error.retryAt ?? 0) > (cooldown?.retryAt ?? Date.now())) {
      cooldown = error;
    }
    throw error;
  }
}

const searchCache = new TTLCache<TorrentSummary[]>();
const topCache = new TTLCache<TorrentSummary[]>();
const detailCache = new TTLCache<TorrentDetail>();

export async function search(query: string, category: number = ALL_CATEGORY): Promise<TorrentSummary[]> {
  const key = `${query}:${category}`;
  return searchCache.withCache(key, config.cacheTtlListingsMs, async () => {
    const payload = await request(`/q.php?q=${encodeURIComponent(query)}&cat=${category}`, listingPayloadSchema);
    return listingsFromPayload(payload);
  });
}

export async function top100(category: number | "all" = "all"): Promise<TorrentSummary[]> {
  const key = `top:${category}`;
  return topCache.withCache(key, config.cacheTtlListingsMs, async () => {
    const payload = await request(`/precompiled/data_top100_${category}.json`, listingPayloadSchema);
    return listingsFromPayload(payload);
  });
}

export async function details(id: number): Promise<TorrentDetail> {
  const key = `details:${id}`;
  return detailCache.withCache(key, config.cacheTtlDetailsMs, async () => {
    const row = await request(`/t.php?id=${id}`, detailPayloadSchema);
    if (row === null) throw new ApiError("Torrent not found", 404);
    if (row.id !== id) throw new ApiError("Upstream returned the wrong torrent");
    const summary = toSummary(row);
    return { ...summary, descrHtml: sanitizeDescription(row.descr) };
  }, (error) => !isTorrentNotFound(error));
}

export function isTorrentNotFound(error: unknown): boolean {
  return error instanceof ApiError && error.status === 404;
}
