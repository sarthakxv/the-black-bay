import { notFound } from "next/navigation";
import { BrowserDetailFallback } from "@/components/browser-detail-fallback";
import { TorrentDetailContent } from "@/components/torrent-detail-content";
import { details, type TorrentDetail } from "@/lib/apibay";
import { logger } from "@/lib/logger";

const log = logger.child("apibay");

export const runtime = "edge";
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
  } catch (error) {
    log.error("details failed", error);
    return <BrowserDetailFallback id={id} />;
  }

  return <TorrentDetailContent detail={detail} />;
}
