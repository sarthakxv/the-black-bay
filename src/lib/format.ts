const UNITS = ["B", "KB", "MB", "GB", "TB"] as const;
const LONG_DATE_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

export function formatTorrentTitle(name: string): string {
  const trimmed = name.trim();
  const withoutDanglingSeparators = trimmed.replace(/[-._]+$/u, "");
  return withoutDanglingSeparators || trimmed;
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

export function formatDate(unixSeconds: number): string {
  if (!Number.isFinite(unixSeconds) || unixSeconds <= 0) return "—";
  return new Date(unixSeconds * 1000).toISOString().slice(0, 10);
}

export function formatDateLong(unixSeconds: number): string {
  if (!Number.isFinite(unixSeconds) || unixSeconds <= 0) return "—";
  return LONG_DATE_FORMATTER.format(new Date(unixSeconds * 1000));
}

export function formatRelativeAge(unixSeconds: number, now = Date.now()): string {
  if (!Number.isFinite(unixSeconds) || unixSeconds <= 0) return "—";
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
