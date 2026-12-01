import { details, isTorrentNotFound } from "@/lib/apibay";
import { logger } from "@/lib/logger";
import { NOINDEX_HEADERS } from "@/lib/seo";
import { parseTorrentId } from "@/lib/torrent-model";
import { upstreamErrorResponse } from "../upstream-error";

export const runtime = "edge";
export const preferredRegion = "fra1";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const id = parseTorrentId(new URL(request.url).searchParams.get("id"));
  if (id === undefined) {
    return Response.json({ error: "invalid id" }, { status: 400, headers: NOINDEX_HEADERS });
  }

  try {
    return Response.json(await details(id), { headers: NOINDEX_HEADERS });
  } catch (error) {
    if (isTorrentNotFound(error)) {
      return Response.json({ error: "torrent not found" }, { status: 404, headers: NOINDEX_HEADERS });
    }
    logger.child("apibay/detail").error("upstream failed", error);
    return upstreamErrorResponse(error);
  }
}
