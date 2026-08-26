import { describe, expect, it } from "vitest";
import { formatDate, formatSize, formatTorrentTitle } from "./format";

describe("formatTorrentTitle", () => {
  it("removes dangling separators from incomplete upstream titles", () => {
    expect(formatTorrentTitle("The.Sopranos.S01.1080p.BluRay.x265-")).toBe(
      "The.Sopranos.S01.1080p.BluRay.x265",
    );
    expect(formatTorrentTitle("Release.Name.__")).toBe("Release.Name");
  });

  it("does not change complete titles", () => {
    expect(formatTorrentTitle("Spider-Man: Brand New Day")).toBe(
      "Spider-Man: Brand New Day",
    );
  });
});

describe("formatSize", () => {
  it("formats byte scales", () => {
    expect(formatSize(512)).toBe("512 B");
    expect(formatSize(3654957056)).toBe("3.4 GB");
  });

  it("handles junk values", () => {
    expect(formatSize(0)).toBe("—");
    expect(formatSize(-5)).toBe("—");
  });
});

describe("formatDate", () => {
  it("renders unix seconds as ISO date", () => {
    expect(formatDate(1785517204)).toBe("2026-07-31");
  });

  it("handles junk values", () => {
    expect(formatDate(0)).toBe("—");
  });
});
