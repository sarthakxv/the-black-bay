import Link from "next/link";
import { ArrowLeft, ArrowUpRight, ShieldCheck } from "lucide-react";
import { CopyMagnetButton, CopyTextButton } from "@/components/copy-magnet-button";
import { DescriptionDisclosure } from "@/components/description-disclosure";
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

export function TorrentDetailContent({ detail, magnet }: { detail: TorrentDetail; magnet: string }) {
  const parsed = parseRelease(detail.name);
  const tags = formatReleaseTags(parsed);
  const displayName = parsed.title;
  const parentCode = categoryParentCode(detail.category);
  const parentLabel = categoryParentLabel(detail.category);
  const childLabel = categoryLeafLabel(detail.category);
  const added = formatDateLong(detail.addedUnix);
  const uploader = detail.username ?? "—";
  const fileCount = detail.numFiles === undefined ? "—" : numberFormat.format(detail.numFiles);
  const stats = [
    { label: "Seeders", value: numberFormat.format(detail.seeders), tone: "text-seed" },
    { label: "Leechers", value: numberFormat.format(detail.leechers), tone: "text-leech" },
    { label: "Size", value: formatSize(detail.sizeBytes) },
    { label: "Added", value: added },
    { label: "Uploader", value: uploader },
    { label: "Contents", value: detail.numFiles === undefined ? fileCount : `${fileCount} ${detail.numFiles === 1 ? "file" : "files"}` },
    { label: "Category", value: childLabel },
  ];

  return (
    <article>
      <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
        <ArrowLeft className="size-3.5" strokeWidth={1.75} />
        <Link href={parentCode === 0 ? "/top" : `/top/${parentCode}`} className="hover:text-foreground hover:underline hover:underline-offset-4">
          {parentLabel}
        </Link>
        <span aria-hidden="true">/</span>
        <span>{childLabel}</span>
      </nav>

      <header className="max-w-5xl">
        <h1 className="break-words text-[28px] font-bold leading-[1.2] text-balance">{displayName}</h1>
        {tags ? <p className="mt-2 text-[12px] text-muted-foreground text-pretty">{tags}</p> : null}
        <p className={`text-[13px] text-muted-foreground text-pretty ${tags ? "mt-1" : "mt-2"}`}>
          {childLabel} · {formatSize(detail.sizeBytes)} · {added}
        </p>
        <div className="mt-3 flex min-h-6 flex-wrap items-center gap-2 text-[11px]">
          {detail.status ? (
            <span className="inline-flex h-6 items-center gap-1.5 rounded-md bg-seed-soft px-2 font-medium text-seed">
              <ShieldCheck className="size-3.5" strokeWidth={1.75} />
              {detail.status}
            </span>
          ) : null}
          {detail.imdb ? (
            <a
              href={`https://www.imdb.com/title/${detail.imdb}/`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-6 items-center gap-1.5 rounded-md bg-secondary px-2 text-muted-foreground transition-colors duration-150 hover:text-foreground"
            >
              IMDb <span className="font-mono">{detail.imdb}</span>
            </a>
          ) : null}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <CopyMagnetButton magnet={magnet} />
          <a
            href={magnet}
            className="inline-flex h-9 items-center justify-center gap-2 rounded-md border border-rule-strong bg-card px-3.5 text-[12px] font-medium transition-colors duration-150 hover:bg-accent"
          >
            Open magnet
            <ArrowUpRight className="size-3.5" strokeWidth={1.75} />
          </a>
        </div>
      </header>

      <dl className="mt-8 grid grid-cols-2 border-y border-rule py-4 sm:grid-cols-3 lg:grid-cols-7">
        {stats.map((stat, index) => (
          <div
            key={stat.label}
            className={`min-w-0 px-3 py-2 first:pl-0 lg:border-r lg:border-rule lg:py-0 lg:last:border-r-0 ${index % 2 === 0 ? "max-sm:pl-0" : ""}`}
          >
            <dd className={`truncate text-[15px] font-medium tabular-nums ${stat.tone ?? ""}`} title={stat.value}>
              {stat.value}
            </dd>
            <dt className="mt-1 text-[9px] font-medium uppercase text-muted-foreground">{stat.label}</dt>
          </div>
        ))}
      </dl>

      <section className="mt-8">
        <h2 className="section-kicker">Details</h2>
        <div className="mt-3 grid gap-x-10 lg:grid-cols-2">
          <dl>
            <MetadataRow label="Release name">
              <span className="block break-all font-mono text-[11px] leading-5">{detail.name}</span>
            </MetadataRow>
            <MetadataRow label="Category">{parentLabel} / {childLabel}</MetadataRow>
            <MetadataRow label="Uploader">{uploader}</MetadataRow>
            <MetadataRow label="Added">
              {detail.addedUnix === undefined ? added : <time dateTime={new Date(detail.addedUnix * 1000).toISOString()}>{added}</time>}
            </MetadataRow>
            <MetadataRow label="File count">{fileCount}</MetadataRow>
          </dl>
          <dl>
            {typeof detail.id === "number" ? (
              <MetadataRow label="Torrent ID"><span className="font-mono tabular-nums">{detail.id}</span></MetadataRow>
            ) : null}
            <MetadataRow label="IMDb">{detail.imdb ?? "—"}</MetadataRow>
            <MetadataRow label="Status">{detail.status ?? (typeof detail.id === "number" ? "Standard" : "—")}</MetadataRow>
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
        <h2 className="section-kicker mb-3">Description</h2>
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
