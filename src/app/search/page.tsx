import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ErrorState } from "@/components/error-state";
import { SearchBar } from "@/components/search-bar";
import { TorrentList } from "@/components/torrent-list";
import { isValidCategory, ALL_CATEGORY } from "@/lib/categories";
import { search, type TorrentSummary } from "@/lib/apibay";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Search" };

interface Props {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

function firstString(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function SearchPage({ searchParams }: Props) {
  const params = await searchParams;
  const query = firstString(params.q)?.trim() ?? "";
  if (!query) redirect("/");

  const rawCat = firstString(params.cat);
  const category = rawCat !== undefined && isValidCategory(Number.parseInt(rawCat, 10))
    ? Number.parseInt(rawCat, 10)
    : ALL_CATEGORY;
  const requestedPage = Number.parseInt(firstString(params.page) ?? "", 10) || 1;

  let results: TorrentSummary[] = [];
  let failed = false;
  try {
    results = await search(query, category);
  } catch {
    failed = true;
  }
  return (
    <div className="space-y-6">
      <SearchBar defaultQuery={query} defaultCategory={category} />
      <h1 className="text-xl font-semibold">
        Results for “{query}”{" "}
        <span className="text-sm font-normal text-muted-foreground">
          ({results.length} found)
        </span>
      </h1>
      {failed ? (
        <ErrorState />
      ) : results.length === 0 ? (
        <p className="py-16 text-center text-muted-foreground">
          Nothing found. Try a different query.
        </p>
      ) : (
        <TorrentList
          torrents={results}
          paginationBase={`/search?q=${encodeURIComponent(query)}&cat=${category}`}
          page={requestedPage}
        />
      )}
    </div>
  );
}
