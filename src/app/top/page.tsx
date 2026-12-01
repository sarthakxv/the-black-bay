import type { Metadata } from "next";
import { TopPageContent } from "@/components/top-page-content";
import { top100 } from "@/lib/knaben";
import type { TorrentSummary } from "@/lib/torrent-model";
import { isUpstreamCoolingDown } from "@/lib/http";
import { logger } from "@/lib/logger";
import { toMetadata, topSeo } from "@/lib/seo";

const log = logger.child("knaben");

export const runtime = "edge";
export const dynamic = "force-dynamic";

export const metadata: Metadata = toMetadata(topSeo());

export default async function TopPage() {
  const generatedAt = Date.now();
  let torrents: TorrentSummary[] = [];
  let failure: "retry" | "cooldown" | undefined;
  try {
    torrents = await top100("all");
  } catch (error) {
    log.error("top100 failed", error);
    failure = isUpstreamCoolingDown(error) ? "cooldown" : "retry";
  }

  return <TopPageContent title="All categories" torrents={torrents} failure={failure} generatedAt={generatedAt} />;
}
