import type { Metadata } from "next";
import { TopPageContent } from "@/components/top-page-content";
import { categoryLabel, isValidCategory } from "@/lib/categories";
import { top100, type TorrentSummary } from "@/lib/apibay";
import { logger } from "@/lib/logger";

const log = logger.child("apibay");

export const runtime = "edge";
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Top 100" };

interface Props {
  params: Promise<{ category: string }>;
}

export default async function TopCategoryPage({ params }: Props) {
  const generatedAt = Date.now();
  const { category } = await params;
  const code = Number.parseInt(category, 10);
  const valid = Number.isInteger(code) && isValidCategory(code);

  let torrents: TorrentSummary[] = [];
  let failed = false;
  try {
    torrents = await top100(valid ? code : "all");
  } catch (error) {
    log.error("top100 failed", error);
    failed = true;
  }

  return (
    <TopPageContent
      title={valid ? categoryLabel(code) : "All categories"}
      torrents={torrents}
      activeCode={valid ? code : undefined}
      failed={failed}
      generatedAt={generatedAt}
    />
  );
}
