import type { Metadata } from "next";
import { TopPageContent } from "@/components/top-page-content";
import { top100, type TorrentSummary } from "@/lib/apibay";
import { logger } from "@/lib/logger";
import { toMetadata, topSeo } from "@/lib/seo";

const log = logger.child("apibay");

export const runtime = "edge";
export const dynamic = "force-dynamic";

export const metadata: Metadata = toMetadata(topSeo());

export default async function TopPage() {
  const generatedAt = Date.now();
  let torrents: TorrentSummary[] = [];
  let failed = false;
  try {
    torrents = await top100("all");
  } catch (error) {
    log.error("top100 failed", error);
    failed = true;
  }

  return <TopPageContent title="All categories" torrents={torrents} failed={failed} generatedAt={generatedAt} />;
}
