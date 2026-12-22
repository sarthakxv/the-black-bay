import type { NextRequest } from "next/server";
import { adultEnabled } from "@/lib/content-preference";
import { top100 } from "@/lib/knaben";
import { isAdultCategory, parseCategory } from "@/lib/categories";
import { logger } from "@/lib/logger";
import { NOINDEX_HEADERS } from "@/lib/seo";
import { upstreamErrorResponse } from "../upstream-error";

export const runtime = "edge";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const raw = new URL(request.url).searchParams.get("category") ?? "all";
  const category = raw === "all" ? "all" : parseCategory(raw);
  if (category === undefined) {
    return Response.json({ error: "invalid category" }, { status: 400, headers: NOINDEX_HEADERS });
  }

  if (isAdultCategory(category) && !adultEnabled(request.cookies)) {
    return Response.json({ error: "Category unavailable" }, { status: 403, headers: NOINDEX_HEADERS });
  }

  try {
    return Response.json(await top100(category), { headers: NOINDEX_HEADERS });
  } catch (error) {
    logger.child("knaben/top").error("upstream failed", error);
    return upstreamErrorResponse(error);
  }
}
