"use client";

import { useMemo, useState } from "react";
import { Check, ChevronDown, X } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { Pagination } from "@/components/pagination";
import { TorrentTable, type TableVariant } from "@/components/torrent-table";
import type { TorrentSummary } from "@/lib/apibay";
import type { TorrentId } from "@/lib/torrent-model";
import { filterTorrents, QUICK_FILTERS } from "@/lib/filter-torrents";
import { paginate } from "@/lib/paginate";
import {
  DEFAULT_TORRENT_SORT,
  sortTorrents,
  toggleTorrentSort,
  type TorrentSort,
} from "@/lib/sort-torrents";

export function TorrentList({
  torrents,
  paginationBase,
  page = 1,
  generatedAt,
  variant = "results",
  magnetById,
}: {
  torrents: TorrentSummary[];
  paginationBase?: string;
  page?: number;
  generatedAt: number;
  variant?: Extract<TableVariant, "ranking" | "results">;
  magnetById?: Record<TorrentId, string>;
}) {
  const [keyword, setKeyword] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [sort, setSort] = useState<TorrentSort>(DEFAULT_TORRENT_SORT);

  const filtered = useMemo(
    () => filterTorrents(torrents, keyword, tags),
    [torrents, keyword, tags],
  );
  const sortable = variant === "results";
  const ordered = useMemo(() => sortable ? sortTorrents(filtered, sort) : filtered, [filtered, sort, sortable]);
  const paginated = paginationBase ? paginate(ordered, page) : null;
  const visible = paginated?.items ?? ordered;
  const originalRankById = useMemo(
    () => new Map(torrents.map((torrent, index) => [torrent.id, index + 1])),
    [torrents],
  );
  const filtering = keyword.trim() !== "" || tags.length > 0;

  function toggleTag(tag: string): void {
    setTags((current) =>
      current.includes(tag) ? current.filter((item) => item !== tag) : [...current, tag],
    );
  }

  return (
    <div>
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <input
          type="search"
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
          placeholder="Filter this list…"
          aria-label="Filter torrents by keyword"
          className="h-8 w-full rounded-md border border-input bg-card px-2.5 text-[12px] outline-none placeholder:text-muted-foreground sm:max-w-64"
        />
        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <button
              type="button"
              className="flex h-8 items-center justify-between gap-2 rounded-md border border-rule-strong bg-card px-2.5 text-[12px] text-muted-foreground outline-none transition-colors duration-150 hover:bg-accent hover:text-foreground sm:justify-center"
            >
              Quick filters{tags.length > 0 ? ` · ${tags.length}` : ""}
              <ChevronDown className="size-3.5" strokeWidth={1.75} />
            </button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content
              sideOffset={4}
              align="start"
              className="z-30 w-52 rounded-md border border-rule-strong bg-popover p-1 shadow-xs duration-150 ease-out [transform-origin:var(--radix-dropdown-menu-content-transform-origin,center)] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0 data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95"
            >
              <DropdownMenu.Label className="px-2 py-1.5 text-[10px] font-semibold uppercase text-muted-foreground">
                Release tags
              </DropdownMenu.Label>
              {QUICK_FILTERS.map((tag) => (
                <DropdownMenu.CheckboxItem
                  key={tag}
                  checked={tags.includes(tag)}
                  onCheckedChange={() => toggleTag(tag)}
                  onSelect={(event) => event.preventDefault()}
                  className="relative flex h-8 cursor-default select-none items-center rounded-sm pl-7 pr-2 text-[12px] outline-none data-[highlighted]:bg-accent"
                >
                  <DropdownMenu.ItemIndicator className="absolute left-2">
                    <Check className="size-3.5" />
                  </DropdownMenu.ItemIndicator>
                  {tag}
                </DropdownMenu.CheckboxItem>
              ))}
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
        {filtering ? (
          <button
            type="button"
            onClick={() => {
              setKeyword("");
              setTags([]);
            }}
            className="flex h-8 items-center gap-1.5 self-start px-1 text-[11px] text-muted-foreground transition-colors duration-150 hover:text-foreground"
          >
            <X className="size-3.5" />
            Clear
          </button>
        ) : null}
        {filtering ? (
          <p className="text-[11px] tabular-nums text-muted-foreground sm:ml-auto">
            {filtered.length} of {torrents.length} match
          </p>
        ) : null}
      </div>
      {filtered.length === 0 ? (
        <div className="border-y border-rule py-8">
          <p className="font-medium">No torrents match these filters.</p>
          <button
            type="button"
            onClick={() => {
              setKeyword("");
              setTags([]);
            }}
            className="mt-2 text-[12px] text-muted-foreground underline underline-offset-4 hover:text-foreground"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <>
          <TorrentTable
            torrents={visible}
            variant={variant}
            generatedAt={generatedAt}
            magnetById={magnetById}
            sort={sortable ? sort : undefined}
            onSort={sortable ? (key) => setSort((current) => toggleTorrentSort(current, key)) : undefined}
            originalRankById={originalRankById}
          />
          {paginationBase && paginated ? (
            <Pagination
              base={paginationBase}
              page={paginated.page}
              totalPages={paginated.totalPages}
            />
          ) : null}
        </>
      )}
    </div>
  );
}
