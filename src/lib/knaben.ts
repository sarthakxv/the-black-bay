import { z } from "zod";
import { isBlocked } from "./blocklist";
import { TTLCache } from "./cache";
import { ALL_CATEGORY, isAdultCategory } from "./categories";
import { config } from "./config";
import { ApiError, fetchJson } from "./http";
import { sanitizeDescription } from "./sanitize";
import { infoHashSchema, type TorrentDetail, type TorrentSummary } from "./torrent-model";

const KNABEN_BASE_URL = "https://api.knaben.org";

// Translate the app's existing category URLs to Knaben's category IDs.
const categoryMap = new Map<number, number[]>([
  [100, [1000000]], [101, [1001000, 1002000, 6007000]], [102, [1003000]],
  [104, [1002000]], [199, [1005000, 1006000]],
  [200, [2000000, 3000000, 6000000, 1004000]], [201, [3000000]],
  [202, [3004000]], [203, [1004000, 6005000]], [205, [2000000]],
  [207, [3001000, 3003000]], [208, [2001000, 2003000]], [209, [3007000]],
  [299, [2008000, 3008000, 6000000]],
  [300, [4002000, 4003000, 4004000, 8000000]], [301, [4002000]],
  [302, [4003000]], [303, [4004000]], [304, [8000000]], [305, [8002000]],
  [306, [8001000]], [399, [8003000]],
  [400, [4001000, 7000000]], [401, [4001000]],
  [403, [7001000, 7002000, 7003000, 7004000]], [404, [7007000]],
  [405, [7011000, 7012000]], [406, [7005000, 7006000, 7010000, 7013000]],
  [499, [7008000, 7009000, 7014000, 7015000]],
  [500, [5000000]], [501, [5001000]], [503, [5002000]],
  [504, [5003000]], [599, [5004000, 5005000]],
  [600, [9000000, 10000000]], [601, [9001000]], [602, [9002000]],
  [699, [9003000, 9004000, 9005000, 10001000]],
]);

const listingCategories = new Map<number, number>([
  [1000000, 100], [1001000, 101], [1002000, 104], [1003000, 102],
  [1004000, 203], [1005000, 199], [1006000, 199],
  [2000000, 205], [2001000, 208], [2002000, 205], [2003000, 208], [2008000, 299],
  [3000000, 201], [3001000, 207], [3002000, 201], [3003000, 207],
  [3004000, 202], [3005000, 201], [3006000, 201], [3007000, 209], [3008000, 299],
  [4000000, 300], [4001000, 401], [4002000, 301], [4003000, 302], [4004000, 303],
  [5000000, 500], [5001000, 501], [5002000, 503], [5003000, 504], [5004000, 599], [5005000, 599],
  [6000000, 299], [6001000, 299], [6002000, 299], [6003000, 299], [6004000, 299],
  [6005000, 203], [6006000, 601], [6007000, 101], [6008000, 299],
  [7000000, 400], [7001000, 403], [7002000, 403], [7003000, 403], [7004000, 403],
  [7005000, 406], [7006000, 406], [7007000, 404], [7008000, 499], [7009000, 499],
  [7010000, 406], [7011000, 405], [7012000, 405], [7013000, 406], [7014000, 499],
  [8000000, 304], [8001000, 306], [8002000, 305], [8003000, 399],
  [9000000, 600], [9001000, 601], [9002000, 602], [9003000, 699],
  [9004000, 699], [9005000, 699], [10000000, 699], [10001000, 699],
]);

function knabenListingParams(category: number | "all"): URLSearchParams | undefined {
  const params = new URLSearchParams({ o: "seeders", d: "desc", s: "150" });
  if (category === "all" || category === ALL_CATEGORY) return params;
  const mapped = categoryMap.get(category);
  if (!mapped) return undefined;
  params.set("c", mapped.join(","));
  if (isAdultCategory(category)) params.set("xxx", "");
  return params;
}

const rowSchema = z.object({
  hash: infoHashSchema.nullish(),
  title: z.string().min(1),
  categoryId: z.array(z.number()),
  seeders: z.number().nullish(),
  peers: z.number().nullish(),
  bytes: z.number().nullish(),
  date: z.string().nullish(),
  description: z.string().nullish(),
});

const knabenPayloadSchema = z.object({ hits: z.array(z.unknown()) });

function knabenRows(hits: unknown[], allowAdult: boolean): { summary: TorrentSummary; description: string }[] {
  const rows = new Map<string, { summary: TorrentSummary; description: string }>();
  // A mixed-category or duplicate hit can flag a hash even when the first label is benign.
  const restricted = new Set<string>();
  let validRows = 0;
  for (const hit of hits) {
    const parsed = rowSchema.safeParse(hit);
    if (!parsed.success) continue;
    validRows += 1;
    const { hash, title, categoryId, seeders, peers, bytes, date, description } = parsed.data;
    if (!hash || isBlocked(hash)) continue;
    const infoHash = hash.toUpperCase();
    const adultCodes = categoryId.filter(code => code >= 5_000_000 && code < 6_000_000);
    const adult = adultCodes.length > 0;
    if (adult && !allowAdult) {
      restricted.add(infoHash);
      rows.delete(infoHash);
    }
    if (restricted.has(infoHash) || rows.has(infoHash)) continue;

    const added = Date.parse(date ?? "");
    const codes = adult ? adultCodes : categoryId;
    const subcategories = codes.filter((code) => code % 1_000_000 !== 0);
    const category = [...subcategories, ...codes]
      .map((code) => listingCategories.get(code)).find((code) => code !== undefined);
    rows.set(infoHash, {
      summary: {
        id: infoHash,
        name: title,
        infoHash,
        category: category ?? (adult ? 500 : 699),
        seeders: seeders ?? 0,
        leechers: peers ?? 0,
        sizeBytes: bytes ?? 0,
        addedUnix: Number.isFinite(added) ? Math.floor(added / 1_000) : undefined,
      },
      description: description ?? "",
    });
  }
  if (hits.length && validRows === 0) throw new Error("Invalid Knaben listing payload");
  return [...rows.values()];
}

let cooldown: ApiError | undefined;

async function request(path: string, params: URLSearchParams, forPlayback = false) {
  if (cooldown?.retryAt && cooldown.retryAt > Date.now()) throw cooldown;
  try {
    return await fetchJson(`${KNABEN_BASE_URL}${path}?${params}`, knabenPayloadSchema, {
      // File lookup needs the remaining 20 seconds of the Edge response window.
      timeoutMs: forPlayback ? Math.min(3_000, config.apiTimeoutMs) : config.apiTimeoutMs,
      retries: forPlayback ? 0 : config.apiRetries,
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
  return searchCache.withCache(`${category}:${query}`, config.cacheTtlListingsMs, async () => {
    const params = knabenListingParams(category);
    if (!params) return [];
    params.set("q", query);
    params.set("dead", "");
    const { hits } = await request("/v2/search", params);
    return knabenRows(hits, isAdultCategory(category)).map(({ summary }) => summary);
  });
}

export async function top100(category: number | "all" = "all"): Promise<TorrentSummary[]> {
  return topCache.withCache(String(category), config.cacheTtlListingsMs, async () => {
    const params = knabenListingParams(category);
    if (!params) return [];
    const { hits } = await request("/v2/browse", params);
    return knabenRows(hits, isAdultCategory(category)).slice(0, 100).map(({ summary }) => summary);
  });
}

export async function details(
  id: string,
  { allowAdult = false, forPlayback = false }: { allowAdult?: boolean; forPlayback?: boolean } = {},
): Promise<TorrentDetail> {
  if (isBlocked(id)) throw new ApiError("Torrent not found", 404);
  return detailCache.withCache(`${allowAdult}:${forPlayback}:${id}`, config.cacheTtlDetailsMs, async () => {
    const params = new URLSearchParams({ q: id, sf: "hash", s: "10", dead: "" });
    if (allowAdult) params.set("xxx", "");
    const { hits } = await request("/v2/search", params, forPlayback);
    const row = knabenRows(hits, allowAdult).find(({ summary }) => summary.infoHash === id);
    if (!row) throw new ApiError("Torrent not found", 404);
    return { ...row.summary, descrHtml: sanitizeDescription(row.description) };
  }, (error) => !isTorrentNotFound(error));
}

export function isTorrentNotFound(error: unknown): boolean {
  return error instanceof ApiError && error.status === 404;
}
