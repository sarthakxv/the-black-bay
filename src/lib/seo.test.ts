import { describe, expect, it } from "vitest";
import {
  DEFAULT_DESCRIPTION,
  LAN_ROBOTS,
  NOINDEX_HEADERS,
  SITE_NAME,
  homeSeo,
  notFoundSeo,
  searchSeo,
  toMetadata,
  topSeo,
  torrentSeo,
} from "./seo";

describe("homeSeo", () => {
  it("uses an absolute site title, default description, and root canonical", () => {
    expect(homeSeo()).toEqual({
      title: SITE_NAME,
      titleAbsolute: true,
      description: DEFAULT_DESCRIPTION,
      robots: LAN_ROBOTS,
      canonicalPath: "/",
    });
  });
});

describe("searchSeo", () => {
  it("puts the query in the title and description and noindexes the page", () => {
    expect(searchSeo({ query: "Dune", category: 0 })).toEqual({
      title: "Results for “Dune”",
      description: "Search results for “Dune”.",
      robots: LAN_ROBOTS,
      canonicalPath: "/search?q=Dune&cat=0",
    });
  });

  it("names the category in the description when one is selected", () => {
    expect(searchSeo({ query: "Dune", category: 207 }).description).toBe(
      "Search results for “Dune” in Video › HD Movies.",
    );
  });

  it("canonicalizes paginated results to the first page", () => {
    expect(searchSeo({ query: "Dune", category: 200, page: 3 }).canonicalPath).toBe(
      "/search?q=Dune&cat=200",
    );
  });

  it("falls back to Search when the query is empty", () => {
    expect(searchSeo({ query: "   ", category: 0 }).title).toBe("Search");
  });

  it("truncates a long query in the title", () => {
    const query = "a".repeat(80);
    const seo = searchSeo({ query, category: 0 });
    expect(seo.title.endsWith("…")).toBe(true);
    expect(seo.title.length).toBeLessThanOrEqual(60);
  });
});

describe("topSeo", () => {
  it("titles the all-categories listing to match the page heading", () => {
    expect(topSeo()).toEqual({
      title: "Top 100 · All categories",
      description: "The 100 most active torrents across every category.",
      robots: LAN_ROBOTS,
      canonicalPath: "/top",
    });
  });

  it("includes the category label in title, description, and canonical", () => {
    expect(topSeo(200)).toEqual({
      title: "Top 100 · Video",
      description: "The 100 most active torrents in Video.",
      robots: LAN_ROBOTS,
      canonicalPath: "/top/200",
    });
  });
});

describe("torrentSeo", () => {
  it("uses the parsed release title and a category-size-date description", () => {
    const id = "AB".repeat(20);
    expect(
      torrentSeo({
        id,
        name: "Dune.Part.Two.2024.2160p.BluRay.x265-GROUP",
        category: 207,
        sizeBytes: 3654957056,
        addedUnix: 1_710_460_800,
      }),
    ).toEqual({
      title: "Dune Part Two",
      description: "HD Movies · 3.4 GB · 2024-03-15",
      robots: LAN_ROBOTS,
      canonicalPath: `/torrent/${id}`,
    });
  });

  it("truncates a long release title", () => {
    const seo = torrentSeo({
      id: "A".repeat(40),
      name: `${"Word ".repeat(30)}2024.1080p.WEB-DL.x264-GRP`,
      category: 201,
      sizeBytes: 1024,
      addedUnix: 1,
    });
    expect(seo.title.endsWith("…")).toBe(true);
    expect(seo.title.length).toBeLessThanOrEqual(60);
  });
});

describe("notFoundSeo", () => {
  it("uses a short title that the layout template can suffix", () => {
    expect(notFoundSeo().title).toBe("Not found");
    expect(notFoundSeo().canonicalPath).toBeUndefined();
  });
});

describe("toMetadata", () => {
  it("maps absolute titles and canonical paths into the Next metadata shape", () => {
    expect(toMetadata(homeSeo())).toEqual({
      title: { absolute: SITE_NAME },
      description: DEFAULT_DESCRIPTION,
      robots: LAN_ROBOTS,
      alternates: { canonical: "/" },
      openGraph: {
        type: "website",
        siteName: SITE_NAME,
        url: "/",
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
    });
  });

  it("passes through a relative title for the layout template", () => {
    expect(toMetadata(topSeo(200)).title).toBe("Top 100 · Video");
  });
});

describe("NOINDEX_HEADERS", () => {
  it("sets X-Robots-Tag for JSON API responses", () => {
    expect(NOINDEX_HEADERS).toEqual({ "X-Robots-Tag": "noindex", "Cache-Control": "private, no-store" });
  });
});
