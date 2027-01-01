import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { CopyMagnetButton, CopyTextButton } from "@/components/copy-magnet-button";
import { DescriptionDisclosure } from "@/components/description-disclosure";
import { TorrentBackButton } from "@/components/torrent-back-button";
import { TorrentPlayer } from "@/components/torrent-player";
import type { TorrentDetail } from "@/lib/torrent-model";
import {
  categoryLeafLabel,
  categoryParentCode,
  categoryParentLabel,
} from "@/lib/categories";
import { formatDateLong, formatReleaseTags, formatSize } from "@/lib/format";
import { parseRelease } from "@/lib/release-parser";

const numberFormat = new Intl.NumberFormat("en-US");

function MetadataRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid min-h-8 grid-cols-[112px_1fr] items-center gap-3 border-b border-rule py-1.5 last:border-b-0 sm:grid-cols-[128px_1fr]">
      <dt className="text-[12px] text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-[12px] text-foreground">{children}</dd>
    </div>
  );
}

export function TorrentDetailContent({ detail, magnet, webtorUrl }: {
  detail: TorrentDetail;
  magnet: string;
  webtorUrl?: string;
}) {
  const parsed = parseRelease(detail.name);
  const tags = formatReleaseTags(parsed);
  const displayName = parsed.title;
  const parentCode = categoryParentCode(detail.category);
  const parentHref = parentCode === 0 ? "/top" : `/top/${parentCode}`;
  const parentLabel = categoryParentLabel(detail.category);
  const childLabel = categoryLeafLabel(detail.category);
  const added = formatDateLong(detail.addedUnix);
  const swarm = [
    { label: "Seeders", value: detail.seeders, tone: "text-seed" },
    { label: "Leechers", value: detail.leechers, tone: "text-leech" },
  ];

  return (
    <article className="mx-auto w-full max-w-[1200px]">
      <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
        <TorrentBackButton fallbackHref={parentHref} />
        <span aria-hidden="true">·</span>
        <Link prefetch={false} href={parentHref} className="hover:text-foreground hover:underline hover:underline-offset-4">
          {parentLabel}
        </Link>
        <span aria-hidden="true">/</span>
        <span>{childLabel}</span>
      </nav>

      <header className="max-w-5xl">
        <h1 className="break-words text-3xl leading-tight font-bold tracking-tight text-balance sm:text-4xl">{displayName}</h1>
        {tags ? <p className="mt-2 text-[12px] text-muted-foreground text-pretty">{tags}</p> : null}
        <p className={`text-[13px] text-muted-foreground text-pretty ${tags ? "mt-1" : "mt-2"}`}>
          {childLabel} · {formatSize(detail.sizeBytes)} · {added}
        </p>
      </header>

      <div className={`mt-6 grid items-start gap-5 lg:gap-6 ${webtorUrl ? "lg:grid-cols-[minmax(0,1fr)_312px]" : "sm:max-w-sm"}`}>
        {webtorUrl ? <TorrentPlayer key={detail.infoHash} hash={detail.infoHash} baseUrl={webtorUrl} magnet={magnet} title={displayName} /> : null}

        <section className="rounded-lg border border-rule bg-card p-4 sm:p-5">
          <h2 className="text-sm font-semibold">Torrent access</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            <CopyMagnetButton magnet={magnet} />
            <a
              href={magnet}
              className="inline-flex h-9 items-center justify-center gap-2 rounded-md border border-rule-strong bg-card px-3.5 text-xs font-medium transition-colors duration-150 hover:bg-accent"
            >
              Open magnet
              <ArrowUpRight aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
            </a>
          </div>
          <dl className="mt-5 grid grid-cols-2 divide-x divide-rule border-t border-rule pt-4">
            {swarm.map(({ label, value, tone }) => (
              <div key={label} className="min-w-0 last:pl-4">
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className={`mt-0.5 text-lg font-semibold tabular-nums ${tone}`}>{numberFormat.format(value)}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      <section className="mt-8 border-t border-rule pt-5">
        <h2 className="text-sm font-semibold">Details</h2>
        <div className="mt-2 grid gap-x-10 lg:grid-cols-2">
          <dl>
            <MetadataRow label="Release name">
              <span className="block break-all font-mono text-[11px] leading-5">{detail.name}</span>
            </MetadataRow>
            <MetadataRow label="Category">{parentLabel} / {childLabel}</MetadataRow>
          </dl>
          <dl>
            <MetadataRow label="Added">
              {detail.addedUnix === undefined ? added : <time dateTime={new Date(detail.addedUnix * 1000).toISOString()}>{added}</time>}
            </MetadataRow>
            <MetadataRow label="Swarm total">
              <span className="tabular-nums">{numberFormat.format(detail.seeders + detail.leechers)} peers</span>
            </MetadataRow>
          </dl>
        </div>
        <div className="mt-5">
          <p className="mb-2 text-[12px] text-muted-foreground">Info hash</p>
          <div className="flex h-8 max-w-2xl items-center rounded-sm border border-rule-strong bg-card pl-2.5">
            <code className="min-w-0 flex-1 truncate font-mono text-[11px] text-foreground" title={detail.infoHash}>
              {detail.infoHash}
            </code>
            <CopyTextButton text={detail.infoHash} label="Copy info hash" compact />
          </div>
        </div>
      </section>

      <section className="mt-8 border-t border-rule pt-6">
        <h2 className="mb-3 text-sm font-semibold">Description</h2>
        {detail.descrHtml ? (
          <DescriptionDisclosure html={detail.descrHtml} />
        ) : (
          <div className="rounded-md border border-rule bg-background p-3 text-[12px] text-muted-foreground">
            No description provided.
          </div>
        )}
      </section>
    </article>
  );
}
