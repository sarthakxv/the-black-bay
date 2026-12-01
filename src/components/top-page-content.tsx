import { RefreshCw } from "lucide-react";
import { BrowserListingFallback } from "@/components/browser-listing-fallback";
import { CategoryNav } from "@/components/category-nav";
import { ErrorState } from "@/components/error-state";
import { TorrentList } from "@/components/torrent-list";
import { buildMagnetUri, type TorrentSummary } from "@/lib/torrent-model";
import { config, DEFAULT_APIBAY_BASE_URL } from "@/lib/config";

export function TopPageContent({
  title,
  torrents,
  activeCode,
  failure,
  generatedAt,
}: {
  title: string;
  torrents: TorrentSummary[];
  activeCode?: number;
  failure?: "retry" | "cooldown";
  generatedAt: number;
}) {
  return (
    <div>
      <h1 className="text-[24px] font-bold leading-tight text-balance">Top 100 · {title}</h1>
      <div className="mt-4">
        <CategoryNav activeCode={activeCode} />
      </div>
      <div className="mt-5 flex items-center justify-end gap-2 text-[11px] text-muted-foreground">
        <span>Snapshot</span>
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
        {failure === "cooldown" ? <ErrorState /> : failure === "retry" ? (
          <BrowserListingFallback
            key={activeCode ?? "all"}
            kind="top"
            category={activeCode ?? "all"}
            generatedAt={generatedAt}
            allowDirect={config.torrentSource === "apibay" && config.apibayBaseUrl === DEFAULT_APIBAY_BASE_URL}
            magnetTrackers={config.magnetTrackers}
          />
        ) : torrents.length === 0 ? (
          <p className="py-8 text-sm text-muted-foreground">No torrents found in this category.</p>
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
