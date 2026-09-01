import { describe, expect, it } from "vitest";
import { DEFAULT_SITE_URL, parseSiteUrl } from "./config";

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
