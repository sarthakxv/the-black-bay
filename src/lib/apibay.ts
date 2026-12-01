import type { ZodType } from "zod";
import { TTLCache } from "./cache";
import { config } from "./config";
import { ApiError, fetchJson } from "./http";
import { KNABEN_BASE_URL, knabenListingParams, knabenPayloadSchema, knabenRows } from "./knaben";
import { sanitizeDescription } from "./sanitize";
import { ALL_CATEGORY } from "./categories";
import {
  detailPayloadSchema,
  listingPayloadSchema,
  listingsFromPayload,
  toSummary,
  type TorrentDetail,
  type TorrentId,
  type TorrentSummary,
} from "./torrent-model";

export type { TorrentDetail, TorrentSummary } from "./torrent-model";
export {
  buildMagnetUri,
  listingsFromPayload,
  torrentDetailJsonSchema,
  torrentSummaryJsonSchema,
} from "./torrent-model";

const cooldowns = new Map<string, ApiError>();

async function request<T>(base: string, path: string, schema: ZodType<T>): Promise<T> {
  const cooldown = cooldowns.get(base);
  if (cooldown?.retryAt && cooldown.retryAt > Date.now()) throw cooldown;
  try {
    return await fetchJson(`${base}${path}`, schema, {
      timeoutMs: config.apiTimeoutMs,
      retries: config.apiRetries,
    });
  } catch (error) {
    if (error instanceof ApiError && (error.retryAt ?? 0) > (cooldowns.get(base)?.retryAt ?? Date.now())) {
      cooldowns.set(base, error);
    }
    throw error;
  }
}

const searchCache = new TTLCache<TorrentSummary[]>();
const topCache = new TTLCache<TorrentSummary[]>();
const detailCache = new TTLCache<TorrentDetail>();

export async function search(query: string, category: number = ALL_CATEGORY): Promise<TorrentSummary[]> {
  const key = `${config.torrentSource}:${category}:${query}`;
  return searchCache.withCache(key, config.cacheTtlListingsMs, async () => {
    if (config.torrentSource === "knaben") {
      const params = knabenListingParams(category, 150);
      if (!params) return [];
      params.set("q", query);
      params.set("dead", "");
      const { hits } = await request(KNABEN_BASE_URL, `/v2/search?${params}`, knabenPayloadSchema);
      return knabenRows(hits).map(({ summary }) => summary);
    }
    const payload = await request(config.apibayBaseUrl, `/q.php?q=${encodeURIComponent(query)}&cat=${category}`, listingPayloadSchema);
    return listingsFromPayload(payload);
  });
}

export async function top100(category: number | "all" = "all"): Promise<TorrentSummary[]> {
  const key = `${config.torrentSource}:top:${category}`;
  return topCache.withCache(key, config.cacheTtlListingsMs, async () => {
    if (config.torrentSource === "knaben") {
      const params = knabenListingParams(category, 150);
      if (!params) return [];
      const { hits } = await request(KNABEN_BASE_URL, `/v2/browse?${params}`, knabenPayloadSchema);
      return knabenRows(hits).slice(0, 100).map(({ summary }) => summary);
    }
    const payload = await request(config.apibayBaseUrl, `/precompiled/data_top100_${category}.json`, listingPayloadSchema);
    return listingsFromPayload(payload);
  });
}

export async function details(id: TorrentId): Promise<TorrentDetail> {
  const key = `details:${id}`;
  return detailCache.withCache(key, config.cacheTtlDetailsMs, async () => {
    if (typeof id === "string") {
      const params = new URLSearchParams({ q: id, sf: "hash", s: "10", dead: "", xxx: "" });
      const { hits } = await request(KNABEN_BASE_URL, `/v2/search?${params}`, knabenPayloadSchema);
      const row = knabenRows(hits).find(({ summary }) => summary.infoHash === id);
      if (!row) throw new ApiError("Torrent not found", 404);
      return { ...row.summary, descrHtml: sanitizeDescription(row.description) };
    }
    const row = await request(config.apibayBaseUrl, `/t.php?id=${id}`, detailPayloadSchema);
    if (row === null) throw new ApiError("Torrent not found", 404);
    if (row.id !== id) throw new ApiError("Upstream returned the wrong torrent");
    const summary = toSummary(row);
    return { ...summary, descrHtml: sanitizeDescription(row.descr) };
  }, (error) => !isTorrentNotFound(error));
}

export function isTorrentNotFound(error: unknown): boolean {
  return error instanceof ApiError && error.status === 404;
}
