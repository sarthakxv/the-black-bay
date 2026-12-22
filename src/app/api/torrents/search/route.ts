import { search } from "@/lib/knaben";
import { parseCategory } from "@/lib/categories";
import { logger } from "@/lib/logger";
import { NOINDEX_HEADERS } from "@/lib/seo";
import { upstreamErrorResponse } from "../upstream-error";

export const runtime = "edge";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q")?.trim() ?? "";
  if (!query) return Response.json({ error: "missing q" }, { status: 400, headers: NOINDEX_HEADERS });

  const category = parseCategory(searchParams.get("cat") ?? "0");
  if (category === undefined) {
    return Response.json({ error: "invalid category" }, { status: 400, headers: NOINDEX_HEADERS });
  }

  try {
    return Response.json(await search(query, category), { headers: NOINDEX_HEADERS });
  } catch (error) {
    logger.child("knaben/search").error("upstream failed", error);
    return upstreamErrorResponse(error);
  }
}
