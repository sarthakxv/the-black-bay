import { describe, expect, it } from "vitest";
import { parseRelease } from "./release-parser";

describe("parseRelease", () => {
  it("parses a full scene release name", () => {
    const name = "Dune.Part.Two.2024.2160p.UHD.BluRay.REMUX.HDR.DV.HEVC.TrueHD.7.1-GROUP";
    expect(parseRelease(name)).toEqual({
      raw: name,
      title: "Dune Part Two",
      year: 2024,
      resolution: "2160p",
      source: "UHD BluRay",
      releaseType: "REMUX",
      hdr: ["HDR", "Dolby Vision"],
      videoCodec: "HEVC",
      audioCodec: "TrueHD",
      audioChannels: "7.1",
      group: "GROUP",
    });
  });

  it("parses a season pack with a dangling hyphen and no group", () => {
    expect(parseRelease("The.Sopranos.S01.1080p.BluRay.x265-")).toEqual({
      raw: "The.Sopranos.S01.1080p.BluRay.x265-",
      title: "The Sopranos",
      season: 1,
      resolution: "1080p",
      source: "BluRay",
      videoCodec: "x265",
    });
  });

  it("reassembles a dot-split H.264 codec token", () => {
    expect(parseRelease("Movie.2024.1080p.H.264-GROUP")).toEqual({
      raw: "Movie.2024.1080p.H.264-GROUP",
      title: "Movie",
      year: 2024,
      resolution: "1080p",
      videoCodec: "H.264",
      group: "GROUP",
    });
  });

  it("parses season, episode and HDTV source", () => {
    expect(parseRelease("Show.S02E05.720p.HDTV.x264-GRP")).toEqual({
      raw: "Show.S02E05.720p.HDTV.x264-GRP",
      title: "Show",
      season: 2,
      episode: 5,
      resolution: "720p",
      source: "HDTV",
      videoCodec: "x264",
      group: "GRP",
    });
  });

  it("parses glued DDP5.1 audio with channels", () => {
    expect(parseRelease("Movie.2024.1080p.WEB-DL.DDP5.1.H.264-GROUP")).toEqual({
      raw: "Movie.2024.1080p.WEB-DL.DDP5.1.H.264-GROUP",
      title: "Movie",
      year: 2024,
      resolution: "1080p",
      source: "WEB-DL",
      audioCodec: "DD+",
      audioChannels: "5.1",
      videoCodec: "H.264",
      group: "GROUP",
    });
  });

  it("parses separated audio tokens with an Atmos qualifier", () => {
    expect(parseRelease("Movie.2024.2160p.WEB-DL.DDP.5.1.Atmos.HEVC-GROUP")).toEqual({
      raw: "Movie.2024.2160p.WEB-DL.DDP.5.1.Atmos.HEVC-GROUP",
      title: "Movie",
      year: 2024,
      resolution: "2160p",
      source: "WEB-DL",
      audioCodec: "DD+ Atmos",
      audioChannels: "5.1",
      videoCodec: "HEVC",
      group: "GROUP",
    });
  });

  it("prefers the last year token so a title named after a year survives", () => {
    expect(parseRelease("2012.2009.1080p.BluRay.x264-GRP")).toEqual({
      raw: "2012.2009.1080p.BluRay.x264-GRP",
      title: "2012",
      year: 2009,
      resolution: "1080p",
      source: "BluRay",
      videoCodec: "x264",
      group: "GRP",
    });
  });

  it("keeps a year embedded in the title as title text", () => {
    expect(parseRelease("The.2012.Movie.2019.1080p.BluRay.x264-GRP")).toEqual({
      raw: "The.2012.Movie.2019.1080p.BluRay.x264-GRP",
      title: "The 2012 Movie",
      year: 2019,
      resolution: "1080p",
      source: "BluRay",
      videoCodec: "x264",
      group: "GRP",
    });
  });

  it("recognizes HDR10+", () => {
    expect(parseRelease("Movie.2024.2160p.WEB-DL.HDR10+.HEVC-GROUP")).toEqual({
      raw: "Movie.2024.2160p.WEB-DL.HDR10+.HEVC-GROUP",
      title: "Movie",
      year: 2024,
      resolution: "2160p",
      source: "WEB-DL",
      hdr: ["HDR10+"],
      videoCodec: "HEVC",
      group: "GROUP",
    });
  });

  it("collects multiple HDR tokens in order of appearance", () => {
    expect(parseRelease("Movie.2024.2160p.WEB-DL.DV.HDR10.HEVC-GROUP")).toEqual({
      raw: "Movie.2024.2160p.WEB-DL.DV.HDR10.HEVC-GROUP",
      title: "Movie",
      year: 2024,
      resolution: "2160p",
      source: "WEB-DL",
      hdr: ["Dolby Vision", "HDR10"],
      videoCodec: "HEVC",
      group: "GROUP",
    });
  });

  it("recognizes a single-token edition", () => {
    expect(parseRelease("Movie.2019.EXTENDED.1080p.BluRay.x264-GRP")).toEqual({
      raw: "Movie.2019.EXTENDED.1080p.BluRay.x264-GRP",
      title: "Movie",
      year: 2019,
      edition: "Extended",
      resolution: "1080p",
      source: "BluRay",
      videoCodec: "x264",
      group: "GRP",
    });
  });

  it("recognizes a two-token edition phrase", () => {
    expect(parseRelease("Movie.1995.Directors.Cut.720p.BluRay.x264-GRP")).toEqual({
      raw: "Movie.1995.Directors.Cut.720p.BluRay.x264-GRP",
      title: "Movie",
      year: 1995,
      edition: "Directors Cut",
      resolution: "720p",
      source: "BluRay",
      videoCodec: "x264",
      group: "GRP",
    });
  });

  it("strips a container extension after the group", () => {
    expect(parseRelease("Movie.2024.1080p.WEB-DL.x264-GROUP.mkv")).toEqual({
      raw: "Movie.2024.1080p.WEB-DL.x264-GROUP.mkv",
      title: "Movie",
      year: 2024,
      resolution: "1080p",
      source: "WEB-DL",
      videoCodec: "x264",
      group: "GROUP",
      container: "mkv",
    });
  });

  it("does not treat a numeric trailing hyphen segment as a group", () => {
    expect(parseRelease("Movie.Part.1-2.2020.1080p.BluRay.x264-GRP")).toEqual({
      raw: "Movie.Part.1-2.2020.1080p.BluRay.x264-GRP",
      title: "Movie Part 1-2",
      year: 2020,
      resolution: "1080p",
      source: "BluRay",
      videoCodec: "x264",
      group: "GRP",
    });
  });

  it("matches tokens case-insensitively but returns canonical display forms", () => {
    expect(parseRelease("movie.2023.1080p.web-dl.x264-group")).toEqual({
      raw: "movie.2023.1080p.web-dl.x264-group",
      title: "movie",
      year: 2023,
      resolution: "1080p",
      source: "WEB-DL",
      videoCodec: "x264",
      group: "group",
    });
  });

  it("returns the raw name as title when nothing is recognized", () => {
    expect(parseRelease("Just A Name")).toEqual({
      raw: "Just A Name",
      title: "Just A Name",
    });
  });

  it("handles an empty string without throwing", () => {
    expect(parseRelease("")).toEqual({ raw: "", title: "" });
  });

  it("absorbs unrecognized tokens after the title boundary", () => {
    expect(parseRelease("Movie.2024.1080p.GARBLE.x264-GRP")).toEqual({
      raw: "Movie.2024.1080p.GARBLE.x264-GRP",
      title: "Movie",
      year: 2024,
      resolution: "1080p",
      videoCodec: "x264",
      group: "GRP",
    });
  });

  it("parses WEBRip source and bare AAC audio", () => {
    expect(parseRelease("Some.Random.Name.2021.1080p.WEBRip.x264.AAC-GRP")).toEqual({
      raw: "Some.Random.Name.2021.1080p.WEBRip.x264.AAC-GRP",
      title: "Some Random Name",
      year: 2021,
      resolution: "1080p",
      source: "WEBRip",
      videoCodec: "x264",
      audioCodec: "AAC",
      group: "GRP",
    });
  });

  it("recognizes the PROPER release type", () => {
    expect(parseRelease("Movie.2024.1080p.WEB-DL.PROPER.x264-GRP")).toEqual({
      raw: "Movie.2024.1080p.WEB-DL.PROPER.x264-GRP",
      title: "Movie",
      year: 2024,
      resolution: "1080p",
      source: "WEB-DL",
      releaseType: "PROPER",
      videoCodec: "x264",
      group: "GRP",
    });
  });

  it("parses DTS-HD MA with channels", () => {
    expect(parseRelease("Movie.2024.1080p.BluRay.DTS-HD.MA.5.1.x264-GRP")).toEqual({
      raw: "Movie.2024.1080p.BluRay.DTS-HD.MA.5.1.x264-GRP",
      title: "Movie",
      year: 2024,
      resolution: "1080p",
      source: "BluRay",
      audioCodec: "DTS-HD MA",
      audioChannels: "5.1",
      videoCodec: "x264",
      group: "GRP",
    });
  });

  it("does not fabricate fields from an unknown hyphen tail", () => {
    expect(parseRelease("Movie.2024.1080p.x264-REMUX")).toEqual({
      raw: "Movie.2024.1080p.x264-REMUX",
      title: "Movie",
      year: 2024,
      resolution: "1080p",
    });
  });

  it("does not glue the year to a digit-final token like 3D or 4K", () => {
    expect(parseRelease("Movie.2024.3D.1080p.BluRay.x264-GRP")).toEqual({
      raw: "Movie.2024.3D.1080p.BluRay.x264-GRP",
      title: "Movie",
      year: 2024,
      resolution: "1080p",
      source: "BluRay",
      videoCodec: "x264",
      group: "GRP",
    });
    expect(parseRelease("Movie.2024.4K.HDR.HEVC-GROUP")).toEqual({
      raw: "Movie.2024.4K.HDR.HEVC-GROUP",
      title: "Movie",
      year: 2024,
      hdr: ["HDR"],
      videoCodec: "HEVC",
      group: "GROUP",
    });
  });

  it("recognizes the hyphen spelling of DTS-X", () => {
    expect(parseRelease("Movie.2024.1080p.BluRay.DTS-X.x264-GRP")).toEqual({
      raw: "Movie.2024.1080p.BluRay.DTS-X.x264-GRP",
      title: "Movie",
      year: 2024,
      resolution: "1080p",
      source: "BluRay",
      audioCodec: "DTS-X",
      videoCodec: "x264",
      group: "GRP",
    });
  });

  it("keeps channels attached when Atmos comes before them", () => {
    expect(parseRelease("Movie.2024.1080p.TrueHD.Atmos.7.1.x264-GRP")).toEqual({
      raw: "Movie.2024.1080p.TrueHD.Atmos.7.1.x264-GRP",
      title: "Movie",
      year: 2024,
      resolution: "1080p",
      audioCodec: "TrueHD Atmos",
      audioChannels: "7.1",
      videoCodec: "x264",
      group: "GRP",
    });
  });

  it("finds the group when a trailing separator follows it", () => {
    expect(parseRelease("Movie.2024.1080p.BluRay.x264-GROUP.")).toEqual({
      raw: "Movie.2024.1080p.BluRay.x264-GROUP.",
      title: "Movie",
      year: 2024,
      resolution: "1080p",
      source: "BluRay",
      videoCodec: "x264",
      group: "GROUP",
    });
  });

  it("parses Atmos height channels in glued and separated forms", () => {
    expect(parseRelease("Movie.2024.1080p.WEB-DL.DDP7.1.4.H.264-GROUP")).toEqual({
      raw: "Movie.2024.1080p.WEB-DL.DDP7.1.4.H.264-GROUP",
      title: "Movie",
      year: 2024,
      resolution: "1080p",
      source: "WEB-DL",
      audioCodec: "DD+",
      audioChannels: "7.1.4",
      videoCodec: "H.264",
      group: "GROUP",
    });
    expect(parseRelease("Movie.2024.1080p.WEB-DL.DDP.7.1.4.HEVC-GROUP")).toEqual({
      raw: "Movie.2024.1080p.WEB-DL.DDP.7.1.4.HEVC-GROUP",
      title: "Movie",
      year: 2024,
      resolution: "1080p",
      source: "WEB-DL",
      audioCodec: "DD+",
      audioChannels: "7.1.4",
      videoCodec: "HEVC",
      group: "GROUP",
    });
  });

  it("handles whitespace-only input", () => {
    expect(parseRelease("   ")).toEqual({ raw: "", title: "" });
  });

  it("trims dangling separators from the fallback title", () => {
    expect(parseRelease("zzz-").title).toBe("zzz");
    expect(parseRelease("Release.Name.__").title).toBe("Release Name");
  });

  it("rejects out-of-range years and keeps them in the title", () => {
    expect(parseRelease("Movie.9999.1080p")).toEqual({
      raw: "Movie.9999.1080p",
      title: "Movie 9999",
      resolution: "1080p",
    });
  });
});
