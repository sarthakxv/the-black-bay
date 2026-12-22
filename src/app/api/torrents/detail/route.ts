import type { NextRequest } from "next/server";
import { adultEnabled } from "@/lib/content-preference";
import { details, isTorrentNotFound } from "@/lib/knaben";
import { logger } from "@/lib/logger";
import { NOINDEX_HEADERS } from "@/lib/seo";
import { parseTorrentId } from "@/lib/torrent-model";
import { upstreamErrorResponse } from "../upstream-error";

export const runtime = "edge";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const id = parseTorrentId(new URL(request.url).searchParams.get("id"));
  if (id === undefined) {
    return Response.json({ error: "invalid id" }, { status: 400, headers: NOINDEX_HEADERS });
  }

  try {
    return Response.json(await details(id, { allowAdult: adultEnabled(request.cookies) }), { headers: NOINDEX_HEADERS });
  } catch (error) {
    if (isTorrentNotFound(error)) {
      return Response.json({ error: "torrent not found" }, { status: 404, headers: NOINDEX_HEADERS });
    }
    logger.child("knaben/detail").error("upstream failed", error);
    return upstreamErrorResponse(error);
  }
}
