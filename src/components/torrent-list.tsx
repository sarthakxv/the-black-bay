"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { Pagination } from "@/components/pagination";
import { TorrentTable } from "@/components/torrent-table";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { TorrentSummary } from "@/lib/apibay";
import { filterTorrents, QUICK_FILTERS } from "@/lib/filter-torrents";
import { paginate } from "@/lib/paginate";
import { cn } from "@/lib/utils";

export function TorrentList({
  torrents,
  paginationBase,
  page = 1,
}: {
  torrents: TorrentSummary[];
  paginationBase?: string;
  page?: number;
}) {
  const [keyword, setKeyword] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointer(event: MouseEvent): void {
      if (!menuRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: KeyboardEvent): void {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const filtered = useMemo(
    () => filterTorrents(torrents, keyword, tags),
    [torrents, keyword, tags],
  );
  const paginated = paginationBase ? paginate(filtered, page) : null;
  const visible = paginated?.items ?? filtered;
  const filtering = keyword.trim() !== "" || tags.length > 0;

  function toggleTag(tag: string): void {
    setTags((current) =>
      current.includes(tag) ? current.filter((item) => item !== tag) : [...current, tag],
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Input
          type="search"
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
          placeholder="Filter by keyword…"
          aria-label="Filter torrents by keyword"
          className="sm:max-w-xs"
        />
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            aria-expanded={open}
            aria-haspopup="true"
            onClick={() => setOpen((current) => !current)}
            className={cn(buttonVariants({ variant: "outline" }))}
          >
            Quick filters
            {tags.length > 0 ? ` (${tags.length})` : ""}
            <ChevronDown className="size-4" />
          </button>
          {open ? (
            <fieldset className="absolute z-20 mt-1 w-52 rounded-md border bg-popover p-1 shadow-xs">
              <legend className="sr-only">Quick filters</legend>
              {QUICK_FILTERS.map((tag) => (
                <label
                  key={tag}
                  className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm hover:bg-accent"
                >
                  <input
                    type="checkbox"
                    checked={tags.includes(tag)}
                    onChange={() => toggleTag(tag)}
                    className="size-4 accent-foreground"
                  />
                  {tag}
                </label>
              ))}
            </fieldset>
          ) : null}
        </div>
        {filtering ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setKeyword("");
              setTags([]);
            }}
          >
            Clear
          </Button>
        ) : null}
      </div>
      {filtering ? (
        <p className="text-sm text-muted-foreground">
          {filtered.length} of {torrents.length} match
        </p>
      ) : null}
      {filtered.length === 0 ? (
        <p className="py-16 text-center text-muted-foreground">
          No torrents match these filters.
        </p>
      ) : (
        <>
          <TorrentTable torrents={visible} />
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
