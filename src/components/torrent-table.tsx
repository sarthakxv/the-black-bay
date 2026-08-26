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
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-[45%]">Name</TableHead>
          <TableHead>Category</TableHead>
          <TableHead className="text-right">Size</TableHead>
          <TableHead className="text-right text-green-600 dark:text-green-400">SE</TableHead>
          <TableHead className="text-right text-red-600 dark:text-red-400">LE</TableHead>
          <TableHead className="text-right">Added</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {torrents.map((torrent) => (
          <TableRow key={torrent.id}>
            <TableCell className="max-w-md">
              <Link
                href={`/torrent/${torrent.id}`}
                className="font-medium underline-offset-4 hover:underline"
              >
                {torrent.name}
              </Link>
              {torrent.status && (
                <Badge variant="secondary" className="ml-2 align-middle text-[10px] uppercase">
                  {torrent.status}
                </Badge>
              )}
            </TableCell>
            <TableCell className="whitespace-nowrap text-muted-foreground">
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
