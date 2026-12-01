import type { ParsedRelease } from "./release-parser";

const UNITS = ["B", "KB", "MB", "GB", "TB"] as const;
const LONG_DATE_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

export function formatReleaseTags(parsed: ParsedRelease): string {
  const parts: string[] = [];
  if (parsed.season !== undefined) {
    parts.push(
      `S${String(parsed.season).padStart(2, "0")}${parsed.episode !== undefined ? `E${String(parsed.episode).padStart(2, "0")}` : ""}`,
    );
  }
  if (parsed.year !== undefined) parts.push(String(parsed.year));
  if (parsed.edition) parts.push(parsed.edition);
  if (parsed.resolution) parts.push(parsed.resolution);
  if (parsed.source) parts.push(parsed.source);
  if (parsed.releaseType) parts.push(parsed.releaseType);
  if (parsed.videoCodec) parts.push(parsed.videoCodec);
  if (parsed.hdr) parts.push(...parsed.hdr);
  if (parsed.audioCodec) {
    parts.push(parsed.audioChannels ? `${parsed.audioCodec} ${parsed.audioChannels}` : parsed.audioCodec);
  }
  return parts.join(" · ");
}

export function formatSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "—";
  const exponent = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    UNITS.length - 1,
  );
  const value = bytes / 1024 ** exponent;
  return `${exponent === 0 ? value : value.toFixed(1)} ${UNITS[exponent]}`;
}

export function formatDate(unixSeconds: number | undefined): string {
  if (unixSeconds === undefined || !Number.isFinite(unixSeconds) || unixSeconds <= 0) return "—";
  return new Date(unixSeconds * 1000).toISOString().slice(0, 10);
}

export function formatDateLong(unixSeconds: number | undefined): string {
  if (unixSeconds === undefined || !Number.isFinite(unixSeconds) || unixSeconds <= 0) return "—";
  return LONG_DATE_FORMATTER.format(new Date(unixSeconds * 1000));
}

export function formatRelativeAge(unixSeconds: number | undefined, now = Date.now()): string {
  if (unixSeconds === undefined || !Number.isFinite(unixSeconds) || unixSeconds <= 0) return "—";
  const seconds = Math.max(0, Math.floor((now - unixSeconds * 1000) / 1000));
  if (seconds < 60) return "now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo`;
  return `${Math.floor(months / 12)}y`;
}
