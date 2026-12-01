import type { Metadata } from "next";
import Link from "next/link";
import { BrowserListingFallback } from "@/components/browser-listing-fallback";
import { CategoryNav } from "@/components/category-nav";
import { ErrorState } from "@/components/error-state";
import { SearchBar } from "@/components/search-bar";
import { TorrentTable } from "@/components/torrent-table";
import { top100, type TorrentSummary } from "@/lib/apibay";
import { config, DEFAULT_APIBAY_BASE_URL } from "@/lib/config";
import { isUpstreamCoolingDown } from "@/lib/http";
import { logger } from "@/lib/logger";
import { homeSeo, toMetadata } from "@/lib/seo";

const log = logger.child("apibay");

export const runtime = "edge";
export const preferredRegion = "fra1";
export const dynamic = "force-dynamic";

export const metadata: Metadata = toMetadata(homeSeo());

export default async function HomePage() {
  const generatedAt = Date.now();
  let previews: TorrentSummary[] = [];
  let failure: "retry" | "cooldown" | undefined;
  try {
    previews = (await top100("all")).slice(0, 10);
  } catch (error) {
    log.error("top100 failed", error);
    failure = isUpstreamCoolingDown(error) ? "cooldown" : "retry";
  }

  return (
    <div>
      <section className="space-y-4">
        <h1 className="text-[28px] font-bold leading-tight text-balance">Search the index</h1>
        <SearchBar />
      </section>

      <div className="mt-5">
        <CategoryNav />
      </div>

      <section className="mt-8">
        <div className="flex items-baseline justify-between">
          <h2 className="text-[18px] font-semibold text-balance">Trending now</h2>
          <Link href="/top" className="text-[12px] text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
            View full Top 100 →
          </Link>
        </div>
        <div className="mt-4">
          {failure === "cooldown" ? <ErrorState /> : failure === "retry" ? (
            <BrowserListingFallback
              kind="trending"
              category="all"
              generatedAt={generatedAt}
              allowDirect={config.apibayBaseUrl === DEFAULT_APIBAY_BASE_URL}
            />
          ) : (
            <TorrentTable torrents={previews} variant="trending" generatedAt={generatedAt} />
          )}
        </div>
      </section>
    </div>
  );
}
