import type { Metadata } from "next";
import { TopPageContent } from "@/components/top-page-content";
import { ALL_CATEGORY, categoryLabel, isValidCategory } from "@/lib/categories";
import { top100, type TorrentSummary } from "@/lib/apibay";
import { isUpstreamCoolingDown } from "@/lib/http";
import { logger } from "@/lib/logger";
import { toMetadata, topSeo } from "@/lib/seo";

const log = logger.child("apibay");

export const runtime = "edge";
export const preferredRegion = "fra1";
export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ category: string }>;
}

function parseCategoryParam(raw: string): number | undefined {
  const code = Number.parseInt(raw, 10);
  if (!Number.isInteger(code) || !isValidCategory(code) || code === ALL_CATEGORY) return undefined;
  return code;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const code = parseCategoryParam((await params).category);
  return toMetadata(topSeo(code));
}

export default async function TopCategoryPage({ params }: Props) {
  const generatedAt = Date.now();
  const code = parseCategoryParam((await params).category);

  let torrents: TorrentSummary[] = [];
  let failure: "retry" | "cooldown" | undefined;
  try {
    torrents = await top100(code ?? "all");
  } catch (error) {
    log.error("top100 failed", error);
    failure = isUpstreamCoolingDown(error) ? "cooldown" : "retry";
  }

  return (
    <TopPageContent
      title={code === undefined ? "All categories" : categoryLabel(code)}
      torrents={torrents}
      activeCode={code}
      failure={failure}
      generatedAt={generatedAt}
    />
  );
}
