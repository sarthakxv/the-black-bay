const DEFAULT_MAGNET_TRACKERS = [
  "udp://tracker.opentrackr.org:1337/announce",
  "udp://open.tracker.cl:1337/announce",
  "udp://tracker.openbittorrent.com:6969/announce",
  "udp://exodus.desync.com:6969/announce",
];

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

export const config = {
  apibayBaseUrl: process.env.APIBAY_BASE_URL || "https://apibay.org",
  apiTimeoutMs: intEnv("API_TIMEOUT_MS", 8000),
  apiRetries: intEnv("API_RETRIES", 2),
  cacheTtlListingsMs: intEnv("CACHE_TTL_LISTINGS_MS", 600_000),
  cacheTtlDetailsMs: intEnv("CACHE_TTL_DETAILS_MS", 300_000),
  magnetTrackers: listEnv("MAGNET_TRACKERS", DEFAULT_MAGNET_TRACKERS),
};
