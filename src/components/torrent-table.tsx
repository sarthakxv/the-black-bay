"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, ArrowUpDown, Check, Copy, ExternalLink, Magnet } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { categoryLeafLabel } from "@/lib/categories";
import { formatDateLong, formatRelativeAge, formatSize, formatTorrentTitle } from "@/lib/format";
import type { TorrentSummary } from "@/lib/apibay";
import { cn } from "@/lib/utils";

export type TableVariant = "trending" | "ranking" | "results";
type SortKey = "category" | "size" | "seeders" | "leechers" | "age";
type SortDirection = "asc" | "desc";

const numberFormat = new Intl.NumberFormat("en-US");

function compareTorrents(a: TorrentSummary, b: TorrentSummary, key: SortKey): number {
  switch (key) {
    case "category":
      return categoryLeafLabel(a.category).localeCompare(categoryLeafLabel(b.category));
    case "size":
      return a.sizeBytes - b.sizeBytes;
    case "seeders":
      return a.seeders - b.seeders;
    case "leechers":
      return a.leechers - b.leechers;
    case "age":
      return a.addedUnix - b.addedUnix;
  }
}

function SortLabel({
  label,
  sortKey,
  activeKey,
  direction,
  onSort,
}: {
  label: string;
  sortKey: SortKey;
  activeKey: SortKey | null;
  direction: SortDirection | null;
  onSort: (key: SortKey) => void;
}) {
  const active = activeKey === sortKey;
  const Icon = active ? (direction === "asc" ? ArrowUp : ArrowDown) : ArrowUpDown;
  return (
    <button
      type="button"
      onClick={() => onSort(sortKey)}
      className={cn(
        "inline-flex h-8 items-center gap-1 text-[10px] font-semibold uppercase text-muted-foreground outline-none transition-colors duration-150 hover:text-foreground",
        active && "text-foreground",
      )}
    >
      {label}
      <Icon className="size-3" strokeWidth={1.75} />
    </button>
  );
}

function CopyAction({ magnet, name }: { magnet: string; name: string }) {
  const [copied, setCopied] = useState(false);

  async function copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(magnet);
    } catch {
      const area = document.createElement("textarea");
      area.value = magnet;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      document.body.removeChild(area);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  }

  return (
    <button
      type="button"
      onClick={() => void copy()}
      aria-label={`Copy magnet for ${name}`}
      className="flex size-8 items-center justify-center rounded-sm text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-foreground"
    >
      {copied ? <Check className="size-3.5 text-seed" /> : <Copy className="size-3.5" />}
      <span className="sr-only" role="status" aria-live="polite">
        {copied ? "Magnet copied" : ""}
      </span>
    </button>
  );
}

function RowActions({ torrent, magnet, compact = false }: { torrent: TorrentSummary; magnet: string; compact?: boolean }) {
  return (
    <div className={cn("flex items-center justify-end", !compact && "opacity-100 lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-within:opacity-100")}>
      <a
        href={magnet}
        aria-label={`Open magnet for ${torrent.name}`}
        className="flex size-8 items-center justify-center rounded-sm text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-foreground"
      >
        <Magnet className="size-3.5" strokeWidth={1.75} />
      </a>
      <CopyAction magnet={magnet} name={torrent.name} />
      {torrent.imdb ? (
        <a
          href={`https://www.imdb.com/title/${torrent.imdb}/`}
          target="_blank"
          rel="noreferrer"
          aria-label={`Open IMDb for ${torrent.name}`}
          className="flex size-8 items-center justify-center rounded-sm text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-foreground"
        >
          <ExternalLink className="size-3.5" strokeWidth={1.75} />
        </a>
      ) : null}
    </div>
  );
}

export function TorrentTable({
  torrents,
  variant = "results",
  generatedAt,
  magnetById = {},
}: {
  torrents: TorrentSummary[];
  variant?: TableVariant;
  generatedAt: number;
  magnetById?: Record<number, string>;
}) {
  const [sortKey, setSortKey] = useState<SortKey | null>(null);
  const [direction, setDirection] = useState<SortDirection | null>(null);
  const sortable = variant === "ranking";
  const ranked = variant === "trending" || variant === "ranking";
  const displaySortKey = sortKey ?? (sortable ? "seeders" : null);
  const displayDirection = direction ?? (sortable ? "desc" : null);

  function ariaSort(key: SortKey): "ascending" | "descending" | "none" {
    if (displaySortKey !== key) return "none";
    return displayDirection === "asc" ? "ascending" : "descending";
  }

  const rows = useMemo(() => {
    if (!displaySortKey || !displayDirection) return torrents;
    return torrents
      .map((torrent, index) => ({ torrent, index }))
      .sort((a, b) => {
        const result = compareTorrents(a.torrent, b.torrent, displaySortKey);
        return (displayDirection === "asc" ? result : -result) || a.index - b.index;
      })
      .map(({ torrent }) => torrent);
  }, [displayDirection, displaySortKey, torrents]);

  const originalRank = useMemo(
    () => new Map(torrents.map((torrent, index) => [torrent.id, index + 1])),
    [torrents],
  );

  function cycleSort(key: SortKey): void {
    if (sortKey !== key) {
      setSortKey(key);
      setDirection("asc");
    } else if (direction === "asc") {
      setDirection("desc");
    } else {
      setSortKey(null);
      setDirection(null);
    }
  }

  return (
    <div>
      <div className="hidden md:block">
        <Table className="table-fixed text-[13px]">
          <caption className="sr-only">
            {variant === "ranking" ? "Top 100 torrents" : variant === "trending" ? "Trending torrents" : "Torrent results"}
          </caption>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              {ranked ? <TableHead className="hidden w-[4%] xl:table-cell">#</TableHead> : null}
              <TableHead className={ranked ? "w-[52%] xl:w-[44%]" : "w-[52%]"}>Name</TableHead>
              <TableHead aria-sort={sortable ? ariaSort("category") : undefined} className="hidden w-[15%] xl:table-cell">
                {sortable ? (
                  <SortLabel label="Category" sortKey="category" activeKey={displaySortKey} direction={displayDirection} onSort={cycleSort} />
                ) : "Category"}
              </TableHead>
              <TableHead aria-sort={sortable ? ariaSort("size") : undefined} className="w-[14%] text-right xl:w-[9%]">
                {sortable ? (
                  <SortLabel label="Size" sortKey="size" activeKey={displaySortKey} direction={displayDirection} onSort={cycleSort} />
                ) : "Size"}
              </TableHead>
              <TableHead aria-sort={sortable ? ariaSort("seeders") : undefined} className="w-[12%] text-right xl:w-[8%]">
                {sortable ? (
                  <SortLabel label="SE" sortKey="seeders" activeKey={displaySortKey} direction={displayDirection} onSort={cycleSort} />
                ) : <abbr title="Seeders">SE</abbr>}
              </TableHead>
              <TableHead aria-sort={sortable ? ariaSort("leechers") : undefined} className="w-[12%] text-right xl:w-[8%]">
                {sortable ? (
                  <SortLabel label="LE" sortKey="leechers" activeKey={displaySortKey} direction={displayDirection} onSort={cycleSort} />
                ) : <abbr title="Leechers">LE</abbr>}
              </TableHead>
              <TableHead aria-sort={sortable ? ariaSort("age") : undefined} className="hidden w-[9%] text-right xl:table-cell">
                {sortable ? (
                  <SortLabel label="Age" sortKey="age" activeKey={displaySortKey} direction={displayDirection} onSort={cycleSort} />
                ) : "Added"}
              </TableHead>
              {variant === "ranking" ? <TableHead className="w-[10%] text-right">Actions</TableHead> : null}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((torrent) => (
              <TableRow key={torrent.id} className="group h-11">
                {ranked ? (
                  <TableCell className="hidden text-[11px] tabular-nums text-muted-foreground xl:table-cell">
                    {originalRank.get(torrent.id)}
                  </TableCell>
                ) : null}
                <TableCell className="max-w-0 overflow-hidden pr-4">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <Link
                      href={`/torrent/${torrent.id}`}
                      title={formatTorrentTitle(torrent.name)}
                      className="min-w-0 truncate font-medium text-foreground decoration-rule-strong underline-offset-4 hover:underline"
                    >
                      {formatTorrentTitle(torrent.name)}
                    </Link>
                  </div>
                </TableCell>
                <TableCell className="hidden overflow-hidden text-ellipsis text-muted-foreground xl:table-cell">
                  {categoryLeafLabel(torrent.category)}
                </TableCell>
                <TableCell className="text-right tabular-nums text-muted-foreground">
                  {formatSize(torrent.sizeBytes)}
                </TableCell>
                <TableCell className="text-right font-medium tabular-nums text-seed">
                  {numberFormat.format(torrent.seeders)}
                </TableCell>
                <TableCell className="text-right font-medium tabular-nums text-leech">
                  {numberFormat.format(torrent.leechers)}
                </TableCell>
                <TableCell className="hidden text-right tabular-nums text-muted-foreground xl:table-cell">
                  <time dateTime={new Date(torrent.addedUnix * 1000).toISOString()} title={formatDateLong(torrent.addedUnix)}>
                    {formatRelativeAge(torrent.addedUnix, generatedAt)}
                  </time>
                </TableCell>
                {variant === "ranking" ? (
                  <TableCell className="pr-0">
                    <RowActions torrent={torrent} magnet={magnetById[torrent.id] ?? ""} />
                  </TableCell>
                ) : null}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <ol className="divide-y divide-rule border-y border-rule md:hidden">
        {rows.map((torrent) => (
          <li key={torrent.id} className="py-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex min-w-0 items-center gap-1.5">
                  {ranked ? (
                    <span className="w-5 shrink-0 text-[10px] tabular-nums text-muted-foreground">
                      {String(originalRank.get(torrent.id)).padStart(2, "0")}
                    </span>
                  ) : null}
                  <Link href={`/torrent/${torrent.id}`} className="line-clamp-2 text-[13px] font-medium leading-5 text-pretty">
                    {formatTorrentTitle(torrent.name)}
                  </Link>
                </div>
                <p className={cn("mt-1 text-[11px] text-muted-foreground", ranked && "pl-5")}>
                  {categoryLeafLabel(torrent.category)} · {formatSize(torrent.sizeBytes)} · {formatRelativeAge(torrent.addedUnix, generatedAt)}
                </p>
              </div>
              {variant === "ranking" ? <RowActions torrent={torrent} magnet={magnetById[torrent.id] ?? ""} compact /> : null}
            </div>
            <dl className={cn("mt-2 grid grid-cols-2 gap-3 text-[11px]", ranked && "pl-5")}>
              <div className="flex items-baseline gap-1.5">
                <dt className="text-muted-foreground">SE</dt>
                <dd className="font-medium tabular-nums text-seed">{numberFormat.format(torrent.seeders)}</dd>
              </div>
              <div className="flex items-baseline gap-1.5">
                <dt className="text-muted-foreground">LE</dt>
                <dd className="font-medium tabular-nums text-leech">{numberFormat.format(torrent.leechers)}</dd>
              </div>
            </dl>
          </li>
        ))}
      </ol>
    </div>
  );
}
