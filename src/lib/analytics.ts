import type { BeforeSendEvent } from "@vercel/analytics/next";

// Only aggregate visits to the two public landing pages. New routes default to private.
export function redactAnalytics(event: BeforeSendEvent): BeforeSendEvent | null {
  if (event.type !== "pageview") return null;
  try {
    const { protocol, origin, pathname } = new URL(event.url);
    if (protocol !== "https:" && protocol !== "http:") return null;
    if (pathname !== "/" && pathname !== "/top") return null;
    return { type: "pageview", url: origin + pathname };
  } catch {
    return null;
  }
}
