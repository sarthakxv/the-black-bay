const DEFAULT_MAGNET_TRACKERS = [
  "udp://tracker.opentrackr.org:1337/announce",
  "udp://open.tracker.cl:1337/announce",
  "udp://tracker.openbittorrent.com:6969/announce",
  "udp://exodus.desync.com:6969/announce",
];

export const DEFAULT_SITE_URL = "http://localhost:3000";

function intEnv(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isNaN(parsed) ? fallback : parsed;
}

function listEnv(name: string, fallback: string[]): string[] {
  const raw = process.env[name];
  if (!raw) return fallback;
  return raw.split(",").map((item) => item.trim()).filter(Boolean);
}

export function parseSiteUrl(value: string | undefined, fallback = DEFAULT_SITE_URL): string {
  const raw = value?.trim();
  if (!raw) return fallback;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return fallback;
    return raw;
  } catch {
    return fallback;
  }
}

export function parseWebtorUrl(value: string | undefined): string | undefined {
  const address = parseSiteUrl(value, "");
  if (!address) return undefined;

  const url = new URL(address);
  if (url.username || url.password || url.pathname !== "/" || url.search || url.hash) return undefined;
  if (url.hostname === "webtor.io" || url.hostname === "www.webtor.io") return undefined;
  return url.origin;
}

const vercelProductionHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const defaultSiteUrl = parseSiteUrl(vercelProductionHost ? `https://${vercelProductionHost}` : undefined);

export const config = {
  siteUrl: parseSiteUrl(process.env.SITE_URL, defaultSiteUrl),
  webtorUrl: parseWebtorUrl(process.env.WEBTOR_URL),
  apiTimeoutMs: Math.max(1, Math.min(15_000, intEnv("API_TIMEOUT_MS", 8000))),
  apiRetries: Math.max(0, Math.min(3, intEnv("API_RETRIES", 2))),
  cacheTtlListingsMs: intEnv("CACHE_TTL_LISTINGS_MS", 600_000),
  cacheTtlDetailsMs: intEnv("CACHE_TTL_DETAILS_MS", 300_000),
  magnetTrackers: listEnv("MAGNET_TRACKERS", DEFAULT_MAGNET_TRACKERS),
};
