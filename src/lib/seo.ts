import type { Metadata } from "next";
import { ALL_CATEGORY, categoryLabel, categoryLeafLabel } from "./categories";
import { formatDate, formatSize } from "./format";
import { parseRelease } from "./release-parser";

export const SITE_NAME = "theblackbay";
export const DEFAULT_DESCRIPTION = "A quiet, fast index for torrent discovery.";
export const LAN_ROBOTS = { index: false, follow: false } as const;
export const NOINDEX_HEADERS = { "X-Robots-Tag": "noindex", "Cache-Control": "private, no-store" } as const;

const TITLE_MAX = 60;

export type PageSeo = {
  title: string;
  titleAbsolute?: boolean;
  description: string;
  robots: typeof LAN_ROBOTS;
  canonicalPath?: string;
};

export function homeSeo(): PageSeo {
  return {
    title: SITE_NAME,
    titleAbsolute: true,
    description: DEFAULT_DESCRIPTION,
    robots: LAN_ROBOTS,
    canonicalPath: "/",
  };
}

export function searchSeo({
  query,
  category,
}: {
  query: string;
  category: number;
  page?: number;
}): PageSeo {
  const cleaned = sanitizeMeta(query);
  if (!cleaned) {
    return {
      title: "Search",
      description: DEFAULT_DESCRIPTION,
      robots: LAN_ROBOTS,
      canonicalPath: "/",
    };
  }

  const quoted = `“${cleaned}”`;
  const inCategory =
    category !== ALL_CATEGORY && categoryLabel(category) !== "Unknown"
      ? ` in ${categoryLabel(category)}`
      : "";

  return {
    title: clipTitle(`Results for ${quoted}`),
    description: `Search results for ${quoted}${inCategory}.`,
    robots: LAN_ROBOTS,
    canonicalPath: `/search?q=${encodeURIComponent(cleaned)}&cat=${category}`,
  };
}

export function topSeo(category?: number): PageSeo {
  if (category === undefined || category === ALL_CATEGORY) {
    return {
      title: "Top 100 · All categories",
      description: "The 100 most active torrents across every category.",
      robots: LAN_ROBOTS,
      canonicalPath: "/top",
    };
  }

  const label = categoryLabel(category);
  return {
    title: `Top 100 · ${label}`,
    description: `The 100 most active torrents in ${label}.`,
    robots: LAN_ROBOTS,
    canonicalPath: `/top/${category}`,
  };
}

export function torrentSeo({
  id,
  name,
  category,
  sizeBytes,
  addedUnix,
}: {
  id: string;
  name: string;
  category: number;
  sizeBytes: number;
  addedUnix?: number;
}): PageSeo {
  const parsed = parseRelease(name);
  return {
    title: clipTitle(parsed.title || name),
    description: `${categoryLeafLabel(category)} · ${formatSize(sizeBytes)} · ${formatDate(addedUnix)}`,
    robots: LAN_ROBOTS,
    canonicalPath: `/torrent/${id}`,
  };
}

export function notFoundSeo(): PageSeo {
  return {
    title: "Not found",
    description: "That page is not in the index.",
    robots: LAN_ROBOTS,
  };
}

export function toMetadata(seo: PageSeo): Metadata {
  return {
    title: seo.titleAbsolute ? { absolute: seo.title } : seo.title,
    description: seo.description,
    robots: seo.robots,
    ...(seo.canonicalPath !== undefined ? { alternates: { canonical: seo.canonicalPath } } : {}),
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      url: seo.canonicalPath,
      images: [
        {
          url: "/og-image.jpg",
          width: 1200,
          height: 630,
          type: "image/jpeg",
          alt: "theblackbay. A quiet, fast index for torrent discovery. A rocky bay seen from above.",
        },
      ],
    },
    twitter: { card: "summary_large_image" },
  };
}

function sanitizeMeta(value: string): string {
  return value.replace(/[\u0000-\u001F\u007F]/g, "").replace(/\s+/g, " ").trim();
}

function clipTitle(value: string): string {
  if (value.length <= TITLE_MAX) return value;
  return `${value.slice(0, TITLE_MAX - 1).trimEnd()}…`;
}
