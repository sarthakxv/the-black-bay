import Link from "next/link";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { categoryLabel } from "@/lib/categories";
import { formatDate, formatSize } from "@/lib/format";
import type { TorrentSummary } from "@/lib/apibay";

export function TorrentTable({ torrents }: { torrents: TorrentSummary[] }) {
  return (
    <Table className="table-fixed">
      <TableHeader>
        <TableRow>
          <TableHead className="w-[42%]">Name</TableHead>
          <TableHead className="w-[18%]">Category</TableHead>
          <TableHead className="w-[12%] text-right">Size</TableHead>
          <TableHead className="w-[8%] text-right text-green-600 dark:text-green-400">SE</TableHead>
          <TableHead className="w-[8%] text-right text-red-600 dark:text-red-400">LE</TableHead>
          <TableHead className="w-[12%] text-right">Added</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {torrents.map((torrent) => (
          <TableRow key={torrent.id}>
            <TableCell className="max-w-0 overflow-hidden pr-3">
              <div className="flex min-w-0 items-center gap-2">
                <Link
                  href={`/torrent/${torrent.id}`}
                  title={torrent.name}
                  className="min-w-0 truncate font-medium underline-offset-4 hover:underline"
                >
                  {torrent.name}
                </Link>
                {torrent.status && (
                  <Badge variant="secondary" className="shrink-0 text-[10px] uppercase">
                    {torrent.status}
                  </Badge>
                )}
              </div>
            </TableCell>
            <TableCell className="overflow-hidden text-ellipsis text-muted-foreground">
              {categoryLabel(torrent.category)}
            </TableCell>
            <TableCell className="whitespace-nowrap text-right tabular-nums">
              {formatSize(torrent.sizeBytes)}
            </TableCell>
            <TableCell className="text-right tabular-nums">{torrent.seeders}</TableCell>
            <TableCell className="text-right tabular-nums">{torrent.leechers}</TableCell>
            <TableCell className="whitespace-nowrap text-right tabular-nums text-muted-foreground">
              {formatDate(torrent.addedUnix)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
