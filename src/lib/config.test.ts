import { describe, expect, it, vi } from "vitest";
import { DEFAULT_SITE_URL, parseSiteUrl, parseWebtorUrl } from "./config";

describe("parseSiteUrl", () => {
  it("returns the fallback when the value is missing or blank", () => {
    expect(parseSiteUrl(undefined)).toBe(DEFAULT_SITE_URL);
    expect(parseSiteUrl("")).toBe(DEFAULT_SITE_URL);
    expect(parseSiteUrl("   ")).toBe(DEFAULT_SITE_URL);
  });

  it("keeps a valid absolute URL", () => {
    expect(parseSiteUrl("https://bay.lan")).toBe("https://bay.lan");
  });

  it("falls back when the value is not a URL", () => {
    expect(parseSiteUrl("not a url")).toBe(DEFAULT_SITE_URL);
    expect(parseSiteUrl("localhost:3000")).toBe(DEFAULT_SITE_URL);
  });
});

describe("parseWebtorUrl", () => {
  it.each(["http://localhost:8080/", "https://webtor.home.arpa"])("accepts the Webtor origin %s", (url) => {
    expect(parseWebtorUrl(url)).toBe(new URL(url).origin);
  });

  it.each([undefined, "", "webtor:8080", "https://webtor.io", "https://user:pass@webtor.lan", "https://webtor.lan/embed"])(
    "disables streaming for %s",
    (url) => expect(parseWebtorUrl(url)).toBeUndefined(),
  );
});

it.each([
  [undefined, "https://bay.vercel.app"],
  ["invalid", "https://bay.vercel.app"],
  ["https://bay.example", "https://bay.example"],
])("resolves SITE_URL %s on Vercel", async (siteUrl, expected) => {
  vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "bay.vercel.app");
  vi.stubEnv("SITE_URL", siteUrl);
  vi.resetModules();
  try {
    const { config } = await import("./config");
    expect(config.siteUrl).toBe(expected);
  } finally {
    vi.unstubAllEnvs();
  }
});
