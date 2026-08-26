import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CopyMagnetButton } from "@/components/copy-magnet-button";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/error-state";
import { buildMagnetUri, details, type TorrentDetail } from "@/lib/apibay";
import { categoryLabel } from "@/lib/categories";
import { formatDate, formatSize } from "@/lib/format";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function TorrentDetailPage({ params }: Props) {
  const { id: rawId } = await params;
  const id = Number.parseInt(rawId, 10);
  if (!Number.isInteger(id) || id <= 0) notFound();

  let detail: TorrentDetail;
  try {
    detail = await details(id);
  } catch {
    return (
      <ErrorState
        title="Could not load torrent"
        message="The detail endpoint did not respond. Go back and try again."
      />
    );
  }

  const magnet = buildMagnetUri(detail);

  const stats: Array<[string, string]> = [
    ["Seeders", String(detail.seeders)],
    ["Leechers", String(detail.leechers)],
    ["Size", formatSize(detail.sizeBytes)],
    ["Files", String(detail.numFiles)],
    ["Added", formatDate(detail.addedUnix)],
    ["Uploader", detail.username],
  ];

  return (
    <article className="space-y-6">
      <header className="space-y-3">
        <h1 className="text-2xl font-bold leading-snug">{detail.name}</h1>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <Badge variant="outline">{categoryLabel(detail.category)}</Badge>
          {detail.status && (
            <Badge variant="secondary" className="uppercase">
              {detail.status}
            </Badge>
          )}
          {detail.imdb && (
            <a
              href={`https://www.imdb.com/title/${detail.imdb}/`}
              target="_blank"
              rel="noreferrer"
              className="text-muted-foreground underline-offset-4 hover:underline"
            >
              IMDb: {detail.imdb}
            </a>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <a href={magnet}>Open torrent</a>
          </Button>
          <CopyMagnetButton magnet={magnet} />
        </div>
      </header>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Stats</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-2 gap-x-8 gap-y-3 sm:grid-cols-3">
            {stats.map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs uppercase tracking-wide text-muted-foreground">{label}</dt>
                <dd className="font-medium tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Description</CardTitle>
        </CardHeader>
        <CardContent>
          {detail.descrHtml ? (
            <div
              className="prose-sm space-y-3 [&_a]:underline"
              dangerouslySetInnerHTML={{ __html: detail.descrHtml }}
            />
          ) : (
            <p className="text-muted-foreground">No description provided.</p>
          )}
        </CardContent>
      </Card>
    </article>
  );
}
