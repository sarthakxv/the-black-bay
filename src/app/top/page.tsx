import type { Metadata } from "next";
import { CategoryNav } from "@/components/category-nav";
import { ErrorState } from "@/components/error-state";
import { TorrentTable } from "@/components/torrent-table";
import { top100, type TorrentSummary } from "@/lib/apibay";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Top 100" };

export default async function TopPage() {
  let torrents: TorrentSummary[] = [];
  let failed = false;
  try {
    torrents = await top100("all");
  } catch {
    failed = true;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Top 100 — All categories</h1>
      <CategoryNav activeCode={undefined} />
      {failed ? <ErrorState /> : <TorrentTable torrents={torrents} />}
    </div>
  );
}
