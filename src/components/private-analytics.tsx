"use client";

import { Analytics } from "@vercel/analytics/next";
import { redactAnalytics } from "@/lib/analytics";

export function PrivateAnalytics() {
  return <Analytics beforeSend={redactAnalytics} />;
}
