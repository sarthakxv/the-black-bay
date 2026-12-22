import { parseTorrentId } from "./torrent-model";

function parseBlocklist(raw = "") {
  const hashes = new Set<string>();
  for (const entry of raw.split(/[\s,]+/)) {
    if (!entry) continue;
    const id = parseTorrentId(entry);
    if (!id) throw new Error("BLOCKED_INFO_HASHES must contain only 40-character hexadecimal hashes");
    hashes.add(id);
  }
  return hashes;
}

// Deployment configuration is immutable for the lifetime of the Edge caches.
const blocked = parseBlocklist(process.env.BLOCKED_INFO_HASHES);

export function isBlocked(id: string): boolean {
  return blocked.has(id.toUpperCase());
}
