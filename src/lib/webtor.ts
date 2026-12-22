import { z } from "zod";
import { TTLCache } from "./cache";
import { config } from "./config";
import { buildMagnetUri } from "./torrent-model";

const fileSchema = z.object({
  type: z.string(),
  path: z.string().min(1),
  media_format: z.string().optional(),
  size: z.number().int().nonnegative().nullish(),
});
const resourceSchema = z.object({ id: z.string(), file: fileSchema.nullish() });
const listSchema = z.object({ items: z.array(fileSchema).nullable(), items_count: z.number().int().nonnegative() });
const cache = new TTLCache<TorrentFile[]>();
const PAGE_SIZE = 100;
// Leave room for the JSON response before Vercel Edge's 25-second first-byte limit.
const LOOKUP_TIMEOUT_MS = 20_000;

export class WebtorTimeoutError extends Error {}

const apiKey = process.env.WEBTOR_API_KEY?.trim();
export const webtorPlaybackUrl = apiKey ? config.webtorUrl : undefined;

export type TorrentFile = {
  path: string;
  sizeBytes: number | null;
  kind: "video" | "audio" | "image" | "subtitle" | "executable" | "other";
};

function torrentFile({ path, media_format, size }: z.infer<typeof fileSchema>): TorrentFile {
  const file = { path, sizeBytes: size ?? null };
  if (/\.exe$/i.test(path.trimEnd())) return { ...file, kind: "executable" };
  switch (media_format) {
    case "video":
    case "audio":
    case "image":
    case "subtitle":
      return { ...file, kind: media_format };
    default:
      return { ...file, kind: "other" };
  }
}

export async function lookupTorrentFiles(baseUrl: string, key: string, hash: string): Promise<TorrentFile[]> {
  const headers = { Authorization: `Bearer ${key}`, Accept: "application/json" };
  const signal = AbortSignal.timeout(LOOKUP_TIMEOUT_MS);

  async function request(path: string, init?: RequestInit) {
    try {
      const response = await fetch(`${baseUrl}/api/v1/${path}`, {
        ...init,
        headers: { ...headers, ...init?.headers },
        signal,
        cache: "no-store",
        redirect: "error",
      });
      if (!response.ok) {
        await response.body?.cancel();
        throw new Error(`Webtor returned HTTP ${response.status}`);
      }
      return await response.json();
    } catch (error) {
      if (signal.aborted) throw new WebtorTimeoutError("Webtor lookup timed out");
      throw error;
    }
  }

  const resource = resourceSchema.parse(await request("resource/", {
    method: "POST",
    headers: { "Content-Type": "application/octet-stream" },
    body: buildMagnetUri({ infoHash: hash.toLowerCase(), name: "" }),
  }));
  if (resource.id.toLowerCase() !== hash.toLowerCase()) throw new Error("Webtor returned a different torrent");

  if (resource.file?.type === "file") return [torrentFile(resource.file)];

  const files = new Map<string, TorrentFile>();
  let offset = 0;
  do {
    const page = listSchema.parse(await request(`resource/${hash.toLowerCase()}/list?output=list&limit=${PAGE_SIZE}&offset=${offset}`));
    const items = page.items ?? [];
    for (const file of items) {
      if (file.type === "file") files.set(file.path, torrentFile(file));
    }
    offset += items.length;
    if (offset >= page.items_count) break;
    if (!items.length) throw new Error("Incomplete Webtor file list");
  } while (true);
  return [...files.values()];
}

export async function torrentFiles(hash: string): Promise<TorrentFile[]> {
  if (!webtorPlaybackUrl || !apiKey) throw new Error("Webtor is not configured");
  const baseUrl = webtorPlaybackUrl;
  const key = apiKey;
  return cache.withCache(hash, 60 * 60 * 1_000, () => lookupTorrentFiles(baseUrl, key, hash));
}
