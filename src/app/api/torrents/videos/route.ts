import type { NextRequest } from "next/server";
import { adultEnabled } from "@/lib/content-preference";
import { z } from "zod";
import { details, isTorrentNotFound } from "@/lib/knaben";
import { isBlocked } from "@/lib/blocklist";
import { NOINDEX_HEADERS } from "@/lib/seo";
import { infoHashSchema } from "@/lib/torrent-model";
import { torrentFiles, webtorPlaybackUrl, WebtorTimeoutError } from "@/lib/webtor";

export const runtime = "edge";

const bodySchema = z.object({ id: infoHashSchema });
const headers = { ...NOINDEX_HEADERS, "Cache-Control": "no-store" };

export async function POST(request: NextRequest) {
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json") {
    return Response.json({ error: "Expected JSON" }, { status: 415, headers });
  }

  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Invalid torrent ID" }, { status: 400, headers });
  if (isBlocked(body.data.id)) return Response.json({ error: "Torrent not found" }, { status: 404, headers });
  if (!webtorPlaybackUrl) return Response.json({ error: "Video lookup is unavailable" }, { status: 503, headers });

  try {
    const detail = await details(body.data.id.toUpperCase(), { allowAdult: adultEnabled(request.cookies), forPlayback: true });
    return Response.json({ files: await torrentFiles(detail.id) }, { headers });
  } catch (error) {
    if (isTorrentNotFound(error)) return Response.json({ error: "Torrent not found" }, { status: 404, headers });
    if (error instanceof WebtorTimeoutError) {
      return Response.json({ error: "File lookup timed out" }, { status: 504, headers });
    }
    return Response.json({ error: "Could not read the torrent's files" }, { status: 502, headers });
  }
}
