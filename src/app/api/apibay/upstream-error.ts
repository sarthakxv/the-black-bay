import { ApiError, isUpstreamCoolingDown } from "@/lib/http";
import { NOINDEX_HEADERS } from "@/lib/seo";

export function upstreamErrorResponse(error: unknown): Response {
  const headers = new Headers(NOINDEX_HEADERS);
  if (error instanceof ApiError && error.retryAt) {
    const seconds = Math.ceil((error.retryAt - Date.now()) / 1_000);
    if (seconds > 0) headers.set("Retry-After", String(seconds));
  }
  return Response.json({ error: "upstream unavailable" }, {
    status: isUpstreamCoolingDown(error) ? 503 : 502,
    headers,
  });
}
