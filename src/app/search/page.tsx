import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ErrorState } from "@/components/error-state";
import { Pagination } from "@/components/pagination";
import { SearchBar } from "@/components/search-bar";
import { TorrentTable } from "@/components/torrent-table";
import { isValidCategory, ALL_CATEGORY } from "@/lib/categories";
import { paginate } from "@/lib/paginate";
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
  const paginated = paginate(results, requestedPage);

  return (
    <div className="space-y-6">
      <SearchBar defaultQuery={query} defaultCategory={category} />
      <h1 className="text-xl font-semibold">
        Results for “{query}”{" "}
        <span className="text-sm font-normal text-muted-foreground">
          ({paginated.totalItems} found)
        </span>
      </h1>
      {failed ? (
        <ErrorState />
      ) : paginated.totalItems === 0 ? (
        <p className="py-16 text-center text-muted-foreground">
          Nothing found. Try a different query.
        </p>
      ) : (
        <>
          <TorrentTable torrents={paginated.items} />
          <Pagination base={`/search?q=${encodeURIComponent(query)}&cat=${category}`} page={paginated.page} totalPages={paginated.totalPages} />
        </>
      )}
    </div>
  );
}
