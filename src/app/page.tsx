import Link from "next/link";
import { CategoryNav } from "@/components/category-nav";
import { ErrorState } from "@/components/error-state";
import { SearchBar } from "@/components/search-bar";
import { TorrentTable } from "@/components/torrent-table";
import { top100, type TorrentSummary } from "@/lib/apibay";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let previews: TorrentSummary[] = [];
  let failed = false;
  try {
    previews = (await top100("all")).slice(0, 10);
  } catch {
    failed = true;
  }

  return (
    <div className="space-y-10">
      <section className="mx-auto max-w-2xl space-y-6 pt-6 text-center">
        <h1 className="text-4xl font-bold tracking-tight">Torrentz</h1>
        <p className="text-muted-foreground">Search The Pirate Bay. Self-hosted, no tracking.</p>
        <SearchBar />
      </section>

      <CategoryNav />

      <section className="space-y-4">
        <div className="flex items-baseline justify-between">
          <h2 className="text-xl font-semibold">Top 10 right now</h2>
          <Link href="/top" className="text-sm text-muted-foreground underline-offset-4 hover:underline">
            View full Top 100 →
          </Link>
        </div>
        {failed ? <ErrorState /> : <TorrentTable torrents={previews} />}
      </section>
    </div>
  );
}
