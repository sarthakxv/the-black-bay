import { top100 } from "@/lib/apibay";
import { isValidCategory } from "@/lib/categories";
import { logger } from "@/lib/logger";
import { NOINDEX_HEADERS } from "@/lib/seo";

export const runtime = "edge";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const raw = new URL(request.url).searchParams.get("category") ?? "all";
  const category = raw === "all" ? "all" : Number.parseInt(raw, 10);
  if (category !== "all" && !isValidCategory(category)) {
    return Response.json({ error: "invalid category" }, { status: 400, headers: NOINDEX_HEADERS });
  }

  try {
    return Response.json(await top100(category), { headers: NOINDEX_HEADERS });
  } catch (error) {
    logger.child("apibay/top").error("upstream failed", error);
    return Response.json({ error: "upstream unavailable" }, { status: 502, headers: NOINDEX_HEADERS });
  }
}
