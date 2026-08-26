import { RefreshCw } from "lucide-react";
import { BrowserListingFallback } from "@/components/browser-listing-fallback";
import { CategoryNav } from "@/components/category-nav";
import { TorrentList } from "@/components/torrent-list";
import { buildMagnetUri, type TorrentSummary } from "@/lib/torrent-model";

export function TopPageContent({
  title,
  torrents,
  activeCode,
  failed,
  generatedAt,
}: {
  title: string;
  torrents: TorrentSummary[];
  activeCode?: number;
  failed: boolean;
  generatedAt: number;
}) {
  return (
    <div>
      <h1 className="text-[24px] font-bold leading-tight text-balance">Top 100 — {title}</h1>
      <div className="mt-4">
        <CategoryNav activeCode={activeCode} />
      </div>
      <div className="mt-5 flex items-center justify-end gap-2 text-[11px] text-muted-foreground">
        <span>Index snapshot</span>
        <form>
          <button
            type="submit"
            aria-label="Refresh Top 100"
            className="flex size-8 items-center justify-center rounded-sm transition-colors duration-150 hover:bg-accent hover:text-foreground"
          >
            <RefreshCw className="size-3.5" strokeWidth={1.75} />
          </button>
        </form>
      </div>
      <div className="mt-1">
        {failed ? (
          <BrowserListingFallback kind="top" category={activeCode ?? "all"} generatedAt={generatedAt} />
        ) : (
          <TorrentList
            torrents={torrents}
            variant="ranking"
            generatedAt={generatedAt}
            magnetById={Object.fromEntries(torrents.map((torrent) => [torrent.id, buildMagnetUri(torrent)]))}
          />
        )}
      </div>
    </div>
  );
}
