import { z } from "zod";
import { isBlocked } from "@/lib/blocklist";
import { NOINDEX_HEADERS } from "@/lib/seo";
import { infoHashSchema } from "@/lib/torrent-model";
import { torrentFiles, webtorPlaybackUrl, WebtorTimeoutError } from "@/lib/webtor";

export const runtime = "edge";

const bodySchema = z.object({ id: infoHashSchema });
const headers = { ...NOINDEX_HEADERS, "Cache-Control": "no-store" };

export async function POST(request: Request) {
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json") {
    return Response.json({ error: "Expected JSON" }, { status: 415, headers });
  }

  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Invalid torrent ID" }, { status: 400, headers });
  if (isBlocked(body.data.id)) return Response.json({ error: "Torrent not found" }, { status: 404, headers });
  if (!webtorPlaybackUrl) return Response.json({ error: "Video lookup is unavailable" }, { status: 503, headers });

  try {
    return Response.json({ files: await torrentFiles(body.data.id.toUpperCase()) }, { headers });
  } catch (error) {
    if (error instanceof WebtorTimeoutError) {
      return Response.json({ error: "File lookup timed out" }, { status: 504, headers });
    }
    return Response.json({ error: "Could not read the torrent's files" }, { status: 502, headers });
  }
}
