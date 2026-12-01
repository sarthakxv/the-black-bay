import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BrowserDetailFallback } from "@/components/browser-detail-fallback";
import { ErrorState } from "@/components/error-state";
import { TorrentDetailContent } from "@/components/torrent-detail-content";
import { details, isTorrentNotFound, type TorrentDetail } from "@/lib/apibay";
import { config } from "@/lib/config";
import { isUpstreamCoolingDown } from "@/lib/http";
import { logger } from "@/lib/logger";
import { DEFAULT_DESCRIPTION, LAN_ROBOTS, toMetadata, torrentSeo } from "@/lib/seo";
import { buildMagnetUri, parseTorrentId } from "@/lib/torrent-model";

const log = logger.child("apibay");

export const runtime = "edge";
export const preferredRegion = "fra1";
export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const id = parseTorrentId((await params).id);
  if (id === undefined) notFound();

  try {
    return toMetadata(torrentSeo(await details(id)));
  } catch (error) {
    if (isTorrentNotFound(error)) notFound();
    return toMetadata({
      title: "Torrent",
      description: DEFAULT_DESCRIPTION,
      robots: LAN_ROBOTS,
      canonicalPath: `/torrent/${id}`,
    });
  }
}

export default async function TorrentDetailPage({ params }: Props) {
  const id = parseTorrentId((await params).id);
  if (id === undefined) notFound();

  let detail: TorrentDetail;
  try {
    detail = await details(id);
  } catch (error) {
    if (isTorrentNotFound(error)) notFound();
    log.error("details failed", error);
    if (isUpstreamCoolingDown(error)) return <ErrorState />;
    return <BrowserDetailFallback key={id} id={id} magnetTrackers={config.magnetTrackers} />;
  }

  return <TorrentDetailContent detail={detail} magnet={buildMagnetUri(detail)} />;
}
