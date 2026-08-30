const CHANNEL_PLACEHOLDER = "\u0001";

export interface ParsedRelease {
  raw: string;
  title: string;
  year?: number;
  season?: number;
  episode?: number;
  resolution?: string;
  source?: string;
  releaseType?: string;
  videoCodec?: string;
  hdr?: string[];
  audioCodec?: string;
  audioChannels?: string;
  edition?: string;
  group?: string;
  container?: string;
}

const SOURCES: Record<string, string> = {
  BLURAY: "BluRay",
  "BLU-RAY": "BluRay",
  WEBDL: "WEB-DL",
  "WEB-DL": "WEB-DL",
  WEBRIP: "WEBRip",
  WEB: "WEB",
  HDTV: "HDTV",
  BDRIP: "BDRip",
  BRRIP: "BRRip",
  DVDRIP: "DVDRip",
  DVD: "DVD",
  "HD-DVD": "HD DVD",
  PDTV: "PDTV",
  CAM: "CAM",
  SCREENER: "SCREENER",
};

const RELEASE_TYPES: Record<string, string> = {
  REMUX: "REMUX",
  PROPER: "PROPER",
  REPACK: "REPACK",
  HYBRID: "HYBRID",
};

const CODECS: Record<string, string> = {
  X264: "x264",
  X265: "x265",
  H264: "H.264",
  H265: "H.265",
  HEVC: "HEVC",
  AVC: "AVC",
  XVID: "XviD",
  DIVX: "DivX",
  VP9: "VP9",
  AV1: "AV1",
};

const HDR_TOKENS: Record<string, string> = {
  HDR: "HDR",
  HDR10: "HDR10",
  "HDR10+": "HDR10+",
  DV: "Dolby Vision",
  DOVI: "Dolby Vision",
};

const AUDIO: Record<string, string> = {
  TRUEHD: "TrueHD",
  DTS: "DTS",
  "DTS-HD": "DTS-HD",
  "DTS-X": "DTS-X",
  DD: "DD",
  "DD+": "DD+",
  DDP: "DD+",
  EAC3: "EAC3",
  AC3: "AC3",
  AAC: "AAC",
  FLAC: "FLAC",
  LPCM: "LPCM",
  PCM: "PCM",
  MP3: "MP3",
  OPUS: "OPUS",
};

const EDITIONS: Record<string, string> = {
  EXTENDED: "Extended",
  UNCUT: "Uncut",
  UNRATED: "Unrated",
  REMASTERED: "Remastered",
  IMAX: "IMAX",
};

const KNOWN_TOKENS: ReadonlySet<string> = new Set(
  Object.keys({ ...SOURCES, ...RELEASE_TYPES, ...CODECS, ...HDR_TOKENS, ...AUDIO, ...EDITIONS })
    .concat(
      Object.values(SOURCES),
      Object.values(RELEASE_TYPES),
      Object.values(CODECS),
      Object.values(HDR_TOKENS),
      Object.values(AUDIO),
      Object.values(EDITIONS),
      ["UHD", "BLURAY", "DOLBY", "VISION", "MA", "ATMOS", "DIRECTORS", "CUT", "FINAL", "THEATRICAL", "X"],
    )
    .map((token) => token.toUpperCase()),
);

const GLUED_AUDIO = /^(AAC|AC3|EAC3|DDP|DD\+|DD|TRUEHD|DTS|FLAC|MP3|OPUS)([0-9](?:\u0001[0-9]){1,2})$/i;
const BARE_CHANNELS = /^\d(?:\.\d){1,2}$/;
const RESOLUTION = /^(\d{3,4})([PI])$/i;
const SEASON_EPISODE = /^S(\d{1,2})E(\d{1,3})$/i;
const SEASON = /^S(\d{1,2})$/i;
const EPISODE = /^EP?(\d{1,3})$/i;
const YEAR = /^\d{4}$/;
const CONTAINER = /\.(mkv|mp4|avi|mov|wmv|m4v|iso|mpg|mpeg)$/i;
const GROUP = /-([A-Za-z0-9][A-Za-z0-9@]{1,24})$/;

const CHANNEL_PAIR = /(?<![0-9])([0-9])\.([0-9])(?![0-9])/g;

function protectChannels(name: string): string {
  return name
    .replace(CHANNEL_PAIR, "$1" + CHANNEL_PLACEHOLDER + "$2")
    .replace(CHANNEL_PAIR, "$1" + CHANNEL_PLACEHOLDER + "$2");
}

function restore(token: string): string {
  return token.replaceAll(CHANNEL_PLACEHOLDER, ".");
}

function canonicalToken(dictionaries: Record<string, string>[], token: string): string | undefined {
  const upper = token.toUpperCase();
  for (const dictionary of dictionaries) {
    if (!Object.hasOwn(dictionary, upper)) continue;
    return dictionary[upper];
  }
  return undefined;
}

export function parseRelease(name: string): ParsedRelease {
  const raw = name.trim();
  const protectedRaw = protectChannels(raw);

  let container: string | undefined;
  let rest = protectedRaw.replace(/[-._]+$/u, "");
  const containerMatch = rest.match(CONTAINER);
  if (containerMatch) {
    container = containerMatch[1].toLowerCase();
    rest = rest.slice(0, containerMatch.index);
  }

  let group: string | undefined;
  const groupMatch = rest.match(GROUP);
  if (groupMatch) {
    const candidate = groupMatch[1];
    if (/[a-z]/i.test(candidate) && !KNOWN_TOKENS.has(candidate.toUpperCase())) {
      group = candidate;
      rest = rest.slice(0, groupMatch.index);
    }
  }

  const tokens = rest.split(/[._\s]+/).filter((token) => token !== "");
  const consumed = new Array<boolean>(tokens.length).fill(false);

  const result: ParsedRelease = { raw, title: "" };
  let firstHard = Number.POSITIVE_INFINITY;
  let lastYear: number | undefined;
  let lastAudioIndex = -1;
  let atmosAdded = false;

  const markHard = (index: number): void => {
    firstHard = Math.min(firstHard, index);
  };

  for (let i = 0; i < tokens.length; i++) {
    if (consumed[i]) continue;
    const token = tokens[i];
    const next = tokens[i + 1];
    const upper = token.toUpperCase();
    const nextUpper = next?.toUpperCase() ?? "";

    if (upper === "UHD" && nextUpper === "BLURAY") {
      result.source = "UHD BluRay";
      consumed[i] = true;
      consumed[i + 1] = true;
      markHard(i);
      continue;
    }
    if (upper === "DOLBY" && nextUpper === "VISION") {
      result.hdr = [...(result.hdr ?? []), "Dolby Vision"];
      consumed[i] = true;
      consumed[i + 1] = true;
      markHard(i);
      continue;
    }
    if ((upper === "DIRECTORS" || upper === "EXTENDED" || upper === "FINAL" || upper === "THEATRICAL") && nextUpper === "CUT") {
      result.edition = upper === "DIRECTORS" ? "Directors Cut"
        : upper === "EXTENDED" ? "Extended Cut"
        : upper === "FINAL" ? "Final Cut"
        : "Theatrical Cut";
      consumed[i] = true;
      consumed[i + 1] = true;
      markHard(i);
      continue;
    }
    if (upper === "DTS-HD" && nextUpper === "MA") {
      result.audioCodec = "DTS-HD MA";
      lastAudioIndex = i + 1;
      consumed[i] = true;
      consumed[i + 1] = true;
      markHard(i);
      continue;
    }
    if ((upper === "H" || upper === "X") && /^26[45]$/.test(nextUpper)) {
      result.videoCodec = upper === "X" ? `x${nextUpper}` : `H.${nextUpper}`;
      consumed[i] = true;
      consumed[i + 1] = true;
      markHard(i);
      continue;
    }

    const glued = token.match(GLUED_AUDIO);
    if (glued) {
      const canonical = canonicalToken([AUDIO], glued[1]);
      if (canonical !== undefined) {
        result.audioCodec = canonical;
        result.audioChannels = glued[2].split(CHANNEL_PLACEHOLDER).join(".");
        lastAudioIndex = i;
        markHard(i);
        continue;
      }
    }

    const canonical = canonicalToken([RELEASE_TYPES, SOURCES, CODECS, HDR_TOKENS, AUDIO, EDITIONS], token);
    if (canonical !== undefined) {
      if (Object.hasOwn(RELEASE_TYPES, upper)) {
        result.releaseType = canonical;
      } else if (Object.hasOwn(SOURCES, upper)) {
        result.source = canonical;
      } else if (Object.hasOwn(CODECS, upper)) {
        result.videoCodec = canonical;
      } else if (Object.hasOwn(HDR_TOKENS, upper)) {
        result.hdr = [...(result.hdr ?? []), canonical];
      } else if (Object.hasOwn(AUDIO, upper)) {
        result.audioCodec = canonical;
        lastAudioIndex = i;
      } else {
        result.edition = canonical;
      }
      markHard(i);
      continue;
    }

    const resolution = token.match(RESOLUTION);
    if (resolution) {
      result.resolution = resolution[1] + resolution[2].toLowerCase();
      markHard(i);
      continue;
    }

    const seasonEpisode = token.match(SEASON_EPISODE);
    if (seasonEpisode) {
      result.season = Number.parseInt(seasonEpisode[1], 10);
      result.episode = Number.parseInt(seasonEpisode[2], 10);
      markHard(i);
      continue;
    }
    const season = token.match(SEASON);
    if (season) {
      result.season = Number.parseInt(season[1], 10);
      markHard(i);
      continue;
    }
    const episode = token.match(EPISODE);
    if (episode) {
      result.episode = Number.parseInt(episode[1], 10);
      markHard(i);
      continue;
    }

    if (YEAR.test(token)) {
      const value = Number.parseInt(token, 10);
      if (value >= 1900 && value <= 2099) lastYear = i;
      continue;
    }

    const restored = restore(token);
    if (result.audioCodec !== undefined && i === lastAudioIndex + 1 && BARE_CHANNELS.test(restored)) {
      result.audioChannels = restored;
      continue;
    }
    if (result.audioCodec !== undefined && upper === "ATMOS" && i <= lastAudioIndex + 2 && !atmosAdded) {
      result.audioCodec = `${result.audioCodec} Atmos`;
      atmosAdded = true;
      lastAudioIndex = i;
      continue;
    }
    if (result.audioCodec === "DTS" && upper === "X" && i === lastAudioIndex + 1) {
      result.audioCodec = "DTS-X";
      continue;
    }
  }

  const boundary = Math.min(firstHard, lastYear ?? Number.POSITIVE_INFINITY, tokens.length);
  if (lastYear !== undefined) {
    result.year = Number.parseInt(restore(tokens[lastYear]), 10);
  }
  if (group !== undefined) result.group = group;
  if (container !== undefined) result.container = container;
  const title = tokens
    .slice(0, boundary === Number.POSITIVE_INFINITY ? tokens.length : boundary)
    .map(restore)
    .join(" ")
    .trim();
  result.title = title !== "" ? title : raw.replace(/[._\s]+/g, " ").trim();

  return result;
}
