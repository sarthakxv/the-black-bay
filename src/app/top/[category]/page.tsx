import type { Metadata } from "next";
import { CategoryNav } from "@/components/category-nav";
import { ErrorState } from "@/components/error-state";
import { TorrentTable } from "@/components/torrent-table";
import { categoryLabel, isValidCategory } from "@/lib/categories";
import { top100, type TorrentSummary } from "@/lib/apibay";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Top 100" };

interface Props {
  params: Promise<{ category: string }>;
}

export default async function TopCategoryPage({ params }: Props) {
  const { category } = await params;
  const code = Number.parseInt(category, 10);
  const valid = Number.isInteger(code) && isValidCategory(code);

  let torrents: TorrentSummary[] = [];
  let failed = false;
  try {
    torrents = await top100(valid ? code : "all");
  } catch {
    failed = true;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">
        Top 100 — {valid ? categoryLabel(code) : "All categories"}
      </h1>
      <CategoryNav activeCode={valid ? code : undefined} />
      {failed ? <ErrorState /> : <TorrentTable torrents={torrents} />}
    </div>
  );
}
