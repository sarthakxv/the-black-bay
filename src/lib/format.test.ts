import { describe, expect, it } from "vitest";
import { parseRelease } from "./release-parser";
import { formatDate, formatReleaseTags, formatSize } from "./format";

describe("formatReleaseTags", () => {
  it("renders the decision-relevant parsed fields in spec order", () => {
    expect(
      formatReleaseTags(parseRelease("Dune.Part.Two.2024.2160p.UHD.BluRay.REMUX.HDR.DV.HEVC.TrueHD.7.1-GROUP")),
    ).toBe("2024 · 2160p · UHD BluRay · REMUX · HEVC · HDR · Dolby Vision · TrueHD 7.1");
  });

  it("renders a season and episode marker before the year", () => {
    expect(formatReleaseTags(parseRelease("Show.S02E05.720p.HDTV.x264-GRP"))).toBe(
      "S02E05 · 720p · HDTV · x264",
    );
  });

  it("joins audio codec and channels in canonical field order", () => {
    expect(formatReleaseTags(parseRelease("Movie.2024.1080p.WEB-DL.DDP5.1.H.264-GROUP"))).toBe(
      "2024 · 1080p · WEB-DL · H.264 · DD+ 5.1",
    );
  });

  it("includes the edition when present", () => {
    expect(formatReleaseTags(parseRelease("Movie.1995.Directors.Cut.720p.BluRay.x264-GRP"))).toBe(
      "1995 · Directors Cut · 720p · BluRay · x264",
    );
  });

  it("returns an empty string for an unstructured name", () => {
    expect(formatReleaseTags(parseRelease("Just A Name"))).toBe("");
    expect(formatReleaseTags(parseRelease(""))).toBe("");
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
