import { cookies } from "next/headers";
import { adultEnabled } from "@/lib/content-preference";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TopPageContent } from "@/components/top-page-content";
import { ALL_CATEGORY, categoryLabel, parseCategory, isAdultCategory } from "@/lib/categories";
import { top100 } from "@/lib/knaben";
import type { TorrentSummary } from "@/lib/torrent-model";
import { isUpstreamCoolingDown } from "@/lib/http";
import { logger } from "@/lib/logger";
import { toMetadata, topSeo } from "@/lib/seo";

const log = logger.child("knaben");

export const runtime = "edge";
export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ category: string }>;
}

async function parseCategoryParam(raw: string): Promise<number> {
  const code = parseCategory(raw);
  if (code === undefined || code === ALL_CATEGORY) notFound();
  if (isAdultCategory(code) && !adultEnabled(await cookies())) notFound();
  return code;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const code = await parseCategoryParam((await params).category);
  return toMetadata(topSeo(code));
}

export default async function TopCategoryPage({ params }: Props) {
  const generatedAt = Date.now();
  const code = await parseCategoryParam((await params).category);

  let torrents: TorrentSummary[] = [];
  let failure: "retry" | "cooldown" | undefined;
  try {
    torrents = await top100(code);
  } catch (error) {
    log.error("top100 failed", error);
    failure = isUpstreamCoolingDown(error) ? "cooldown" : "retry";
  }

  return (
    <TopPageContent
      title={categoryLabel(code)}
      torrents={torrents}
      activeCode={code}
      failure={failure}
      generatedAt={generatedAt}
    />
  );
}
