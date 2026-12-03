"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ChevronRight, File, Film, Folder, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatSize } from "@/lib/format";
import type { TorrentFile } from "@/lib/webtor";

const FILE_LABELS = {
  video: "Video",
  audio: "Audio",
  image: "Image",
  subtitle: "Subtitle",
  executable: "Windows executable",
  other: "Other file",
} satisfies Record<TorrentFile["kind"], string>;

const byName = new Intl.Collator(undefined, { numeric: true });

export function TorrentFileBrowser({ files, playingPath, onPlay }: {
  files: TorrentFile[];
  playingPath?: string;
  onPlay: (path: string) => void;
}) {
  const [folder, setFolder] = useState<string>();
  const currentCrumb = useRef<HTMLSpanElement>(null);
  const focusOnNavigation = useRef(false);
  const listId = useId();

  const entries = files.map((file) => ({ file, relativePath: file.path.replace(/^\/+/, "") }));
  const commonFolder = entries[0]?.relativePath.split("/")[0];
  const root = commonFolder && entries.every(({ relativePath }) => relativePath.startsWith(`${commonFolder}/`))
    ? commonFolder
    : "";
  const current = folder ?? root;
  const prefix = current ? `${current}/` : "";
  const segments = current ? current.split("/") : [];
  const crumbs = segments.map((name, index) => ({ name, path: segments.slice(0, index + 1).join("/") }));
  if (!root) crumbs.unshift({ name: "Root", path: "" });

  const folders = new Set<string>();
  const visibleFiles: { name: string; file: TorrentFile }[] = [];
  for (const { file, relativePath } of entries) {
    if (!relativePath.startsWith(prefix)) continue;
    const remaining = relativePath.slice(prefix.length);
    const slash = remaining.indexOf("/");
    if (slash === -1) visibleFiles.push({ name: remaining, file });
    else folders.add(remaining.slice(0, slash));
  }

  useEffect(() => {
    if (focusOnNavigation.current) {
      currentCrumb.current?.focus();
      focusOnNavigation.current = false;
    }
  }, [current]);

  function openFolder(path: string) {
    focusOnNavigation.current = true;
    setFolder(path);
  }

  return (
    <div className="border-t border-rule">
      <nav aria-label="Torrent file path" className="flex items-start gap-2 border-b border-rule px-4 py-3 text-sm sm:px-5">
        <Folder aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" strokeWidth={1.6} />
        <ol className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1 text-muted-foreground">
          {crumbs.map(({ name, path }, index) => (
            <li key={path} className="flex min-w-0 items-start gap-1.5 [overflow-wrap:anywhere]">
              <span aria-hidden="true">/</span>
              {index === crumbs.length - 1 ? (
                <span ref={currentCrumb} aria-current="location" tabIndex={-1} className="font-medium text-foreground">{name}</span>
              ) : (
                <button type="button" className="min-w-0 text-left underline-offset-4 hover:text-foreground hover:underline" aria-controls={listId} onClick={() => openFolder(path)}>{name}</button>
              )}
            </li>
          ))}
        </ol>
      </nav>
      <ul key={current} id={listId} aria-label="Files in this folder" className="max-h-96 divide-y divide-rule overflow-y-auto">
        {[...folders].sort(byName.compare).map((name) => (
          <li key={`folder:${name}`}>
            <button type="button" aria-label={`Open folder ${name}`} aria-controls={listId} onClick={() => openFolder(`${prefix}${name}`)} className="flex min-h-14 w-full items-center gap-3 px-4 py-2.5 text-left text-sm hover:bg-accent sm:px-5">
              <Folder aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.6} />
              <span className="min-w-0 flex-1 font-medium [overflow-wrap:anywhere]">{name}</span>
              <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
            </button>
          </li>
        ))}
        {visibleFiles.sort((a, b) => byName.compare(a.name, b.name)).map(({ name, file: { path, kind, sizeBytes } }) => {
          const isOpen = playingPath === path;
          const Icon = kind === "video" ? Film : File;
          return (
            <li key={path} className="flex min-h-14 items-center gap-3 px-4 py-2.5 sm:px-5">
              <Icon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.6} />
              <div className="min-w-0 flex-1">
                <p className="text-sm [overflow-wrap:anywhere]">{name}</p>
                <p className="text-xs text-muted-foreground">{FILE_LABELS[kind]}</p>
              </div>
              {kind === "video" ? (
                <Button type="button" variant="outline" size="sm" disabled={isOpen} aria-label={isOpen ? `Player open for ${name}` : `Play ${name}`} onClick={() => onPlay(path)}>
                  <Play aria-hidden="true" /> {isOpen ? "Player open" : "Play"}
                </Button>
              ) : null}
              <span className="min-w-14 shrink-0 text-right text-xs whitespace-nowrap text-muted-foreground tabular-nums">
                {sizeBytes === 0 ? "0 B" : formatSize(sizeBytes ?? 0)}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
