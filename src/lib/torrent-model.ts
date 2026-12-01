import { z } from "zod";
import { config } from "./config";

export type TorrentId = number | string;

export interface TorrentSummary {
  id: TorrentId;
  name: string;
  infoHash: string;
  category: number;
  seeders: number;
  leechers: number;
  sizeBytes: number;
  numFiles?: number;
  addedUnix?: number;
  username?: string;
  status?: string;
  imdb?: string;
}

export interface TorrentDetail extends TorrentSummary {
  descrHtml: string;
}

export const infoHashSchema = z.string().regex(/^[a-f0-9]{40}$/i);

export const torrentSummaryJsonSchema = z.object({
  id: z.union([z.number(), infoHashSchema]),
  name: z.string(),
  infoHash: infoHashSchema,
  category: z.number(),
  seeders: z.number(),
  leechers: z.number(),
  sizeBytes: z.number(),
  numFiles: z.number().optional(),
  addedUnix: z.number().optional(),
  username: z.string().optional(),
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
  id: z.coerce.number().int().nonnegative(),
  name: z.string(),
  info_hash: infoHashSchema,
  category: z.coerce.number(),
  seeders: z.coerce.number(),
  leechers: z.coerce.number(),
  size: z.coerce.number(),
  num_files: z.coerce.number(),
  added: z.coerce.number().min(0).max(8_640_000_000_000),
  username: z.string(),
  status: z.string().optional(),
  imdb: z.string().nullish(),
});

const missingTorrentIdSchema = z.object({ id: z.union([z.literal(0), z.literal("0")]) });

export const detailPayloadSchema = z.union([
  missingTorrentIdSchema.transform(() => null),
  z.object({ error: z.string().trim().regex(/^(?:torrent )?not found[.!]?$/i) }).transform(() => null),
  summarySchema.extend({ descr: z.string() }),
]);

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

/** Normalize a raw apibay listing array, including precompiled browser responses. */
export function listingsFromPayload(payload: unknown): TorrentSummary[] {
  const rows = listingPayloadSchema.parse(payload);
  // Per-row safeParse: one malformed upstream row must not destroy the listing.
  const summaries: TorrentSummary[] = [];
  let hasSentinel = false;
  for (const item of rows) {
    if (missingTorrentIdSchema.safeParse(item).success) {
      hasSentinel = true;
      continue;
    }
    const parsed = summarySchema.safeParse(item);
    if (parsed.success && parsed.data.id > 0) summaries.push(toSummary(parsed.data));
  }
  if (rows.length && !summaries.length && !hasSentinel) throw new Error("Invalid torrent listing payload");
  return summaries;
}

export function parseTorrentId(raw: string | null): TorrentId | undefined {
  if (raw !== null && infoHashSchema.safeParse(raw).success) return raw.toUpperCase();
  if (raw === null || !/^\d+$/.test(raw)) return undefined;
  const id = Number(raw);
  return Number.isSafeInteger(id) && id > 0 ? id : undefined;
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
