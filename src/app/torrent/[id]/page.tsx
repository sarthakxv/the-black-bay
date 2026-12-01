import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BrowserDetailFallback } from "@/components/browser-detail-fallback";
import { TorrentDetailContent } from "@/components/torrent-detail-content";
import { details, type TorrentDetail } from "@/lib/apibay";
import { logger } from "@/lib/logger";
import { DEFAULT_DESCRIPTION, LAN_ROBOTS, toMetadata, torrentSeo } from "@/lib/seo";

const log = logger.child("apibay");

export const runtime = "edge";
export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ id: string }>;
}

function parseTorrentId(raw: string): number | undefined {
  const id = Number.parseInt(raw, 10);
  if (!Number.isInteger(id) || id <= 0) return undefined;
  return id;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const id = parseTorrentId((await params).id);
  if (id === undefined) notFound();

  try {
    return toMetadata(torrentSeo(await details(id)));
  } catch {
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
    log.error("details failed", error);
    return <BrowserDetailFallback id={id} />;
  }

  return <TorrentDetailContent detail={detail} />;
}
