import { details } from "@/lib/apibay";
import { logger } from "@/lib/logger";
import { NOINDEX_HEADERS } from "@/lib/seo";

export const runtime = "edge";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const id = Number.parseInt(new URL(request.url).searchParams.get("id") ?? "", 10);
  if (!Number.isInteger(id) || id <= 0) {
    return Response.json({ error: "invalid id" }, { status: 400, headers: NOINDEX_HEADERS });
  }

  try {
    return Response.json(await details(id), { headers: NOINDEX_HEADERS });
  } catch (error) {
    logger.child("apibay/detail").error("upstream failed", error);
    return Response.json({ error: "upstream unavailable" }, { status: 502, headers: NOINDEX_HEADERS });
  }
}
