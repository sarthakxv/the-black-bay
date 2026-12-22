import { cookies } from "next/headers";
import { adultEnabled } from "@/lib/content-preference";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BrowserListingFallback } from "@/components/browser-listing-fallback";
import { ErrorState } from "@/components/error-state";
import { SearchBar } from "@/components/search-bar";
import { TorrentList } from "@/components/torrent-list";
import { isAdultCategory, parseCategory } from "@/lib/categories";
import { isUpstreamCoolingDown } from "@/lib/http";
import { search } from "@/lib/knaben";
import { logger } from "@/lib/logger";
import { searchSeo, toMetadata } from "@/lib/seo";
import type { TorrentSummary } from "@/lib/torrent-model";

const log = logger.child("knaben");

export const runtime = "edge";
export const dynamic = "force-dynamic";

interface Props {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

function firstString(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

async function parseSearchParams(params: { [key: string]: string | string[] | undefined }) {
  const query = firstString(params.q)?.trim() ?? "";
  const category = parseCategory(firstString(params.cat) ?? "0");
  const page = Number.parseInt(firstString(params.page) ?? "", 10) || 1;
  if (category !== undefined && isAdultCategory(category) && !adultEnabled(await cookies())) {
    return { query, category: undefined, page };
  }
  return { query, category, page };
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const params = await parseSearchParams(await searchParams);
  if (params.category === undefined) return { title: "Category unavailable" };
  return toMetadata(searchSeo({ ...params, category: params.category }));
}

export default async function SearchPage({ searchParams }: Props) {
  const generatedAt = Date.now();
  const { query, category, page: requestedPage } = await parseSearchParams(await searchParams);
  if (!query) redirect("/");
  if (category === undefined) {
    return (
      <div>
        <SearchBar defaultQuery={query} />
        <h1 className="mt-8 text-[22px] font-semibold">Category unavailable</h1>
        <p className="mt-1 text-sm text-muted-foreground">Choose another category and search again.</p>
      </div>
    );
  }

  let results: TorrentSummary[] = [];
  let failure: "retry" | "cooldown" | undefined;
  try {
    results = await search(query, category);
  } catch (error) {
    log.error("search failed", error);
    failure = isUpstreamCoolingDown(error) ? "cooldown" : "retry";
  }
  return (
    <div>
      <SearchBar defaultQuery={query} defaultCategory={category} />
      <div className="mt-8 flex flex-wrap items-baseline justify-between gap-2 border-b border-rule pb-3">
        <h1 className="text-[22px] font-semibold text-balance">Results for “{query}”</h1>
        {failure ? null : (
          <span className="text-[11px] tabular-nums text-muted-foreground">
            {results.length} {results.length === 1 ? "result" : "results"}
          </span>
        )}
      </div>
      {failure === "cooldown" ? <ErrorState /> : failure === "retry" ? (
        <div className="mt-4">
          <BrowserListingFallback
            key={`${category}:${query}`}
            kind="search"
            category={category}
            generatedAt={generatedAt}
            paginationBase={`/search?q=${encodeURIComponent(query)}&cat=${category}`}
            page={requestedPage}
            query={query}
          />
        </div>
      ) : results.length === 0 ? (
        <div className="py-8">
          <p className="font-medium">No torrents found for “{query}”</p>
          <p className="mt-1 text-[13px] text-muted-foreground">Try another search or category.</p>
        </div>
      ) : (
        <div className="mt-4">
          <TorrentList
            torrents={results}
            paginationBase={`/search?q=${encodeURIComponent(query)}&cat=${category}`}
            page={requestedPage}
            generatedAt={generatedAt}
          />
        </div>
      )}
    </div>
  );
}
