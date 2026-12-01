import { search } from "@/lib/apibay";
import { ALL_CATEGORY, isValidCategory } from "@/lib/categories";
import { logger } from "@/lib/logger";
import { NOINDEX_HEADERS } from "@/lib/seo";
import { upstreamErrorResponse } from "../upstream-error";

export const runtime = "edge";
export const preferredRegion = "fra1";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q")?.trim() ?? "";
  if (!query) return Response.json({ error: "missing q" }, { status: 400, headers: NOINDEX_HEADERS });

  const rawCat = Number.parseInt(searchParams.get("cat") ?? "", 10);
  const category = isValidCategory(rawCat) ? rawCat : ALL_CATEGORY;

  try {
    return Response.json(await search(query, category), { headers: NOINDEX_HEADERS });
  } catch (error) {
    logger.child("apibay/search").error("upstream failed", error);
    return upstreamErrorResponse(error);
  }
}
