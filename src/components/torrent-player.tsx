"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { ChevronDown, CircleAlert, Folder, LoaderCircle, TriangleAlert, X } from "lucide-react";
import { TorrentFileBrowser } from "@/components/torrent-file-browser";
import { Button } from "@/components/ui/button";
import { formatSize } from "@/lib/format";
import type { TorrentFile } from "@/lib/webtor";

const SDK_URL = "https://cdn.jsdelivr.net/npm/@webtor/embed-sdk-js@0.2.19/dist/index.min.js";
const SDK_INTEGRITY = "sha384-fT93IihHLfqyxkbyEznAQX6/Rd/vgXAVemfjJBzlYQKHkbxa2x6N6Yvr/Hm8b8r5";
const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

type Webtor = {
  push(options: {
    id: string;
    baseUrl: string;
    magnet: string;
    path: string;
    width: string;
    height: string;
    on: (event: { name: string }) => void;
  }): void;
};

let sdkRequest: Promise<Webtor> | undefined;

function loadWebtor(): Promise<Webtor> {
  sdkRequest ??= new Promise<Webtor>((resolve, reject) => {
    const script = document.createElement("script");
    const timeout = window.setTimeout(fail, 15_000);

    function fail() {
      window.clearTimeout(timeout);
      script.remove();
      reject(new Error("Unable to load the Webtor SDK"));
    }

    script.src = SDK_URL;
    script.integrity = SDK_INTEGRITY;
    script.crossOrigin = "anonymous";
    script.async = true;
    script.onerror = fail;
    script.onload = () => {
      const { webtor } = window as Window & { webtor?: Webtor };
      if (!webtor || Array.isArray(webtor)) return fail();
      window.clearTimeout(timeout);
      resolve(webtor);
    };
    document.head.append(script);
  }).catch((error: unknown) => {
    sdkRequest = undefined;
    throw error;
  });
  return sdkRequest;
}

function WebtorFrame({ baseUrl, magnet, path, title, onError }: {
  baseUrl: string;
  magnet: string;
  path: string;
  title: string;
  onError: () => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const hostId = useId();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const mount = host.current;
    if (!mount) return;
    let closed = false;
    const timeout = window.setTimeout(onError, 25_000);

    loadWebtor().then((webtor) => {
      if (closed) return;
      webtor.push({
        id: hostId,
        baseUrl,
        magnet,
        path,
        width: "100%",
        height: "100%",
        on: ({ name }) => {
          if (!closed && name === "torrent error") onError();
        },
      });
      const frame = mount.querySelector("iframe");
      if (!frame) throw new Error("Webtor did not create a player");
      frame.title = `Webtor player for ${title}`;
      frame.addEventListener("load", () => {
        window.clearTimeout(timeout);
        if (!closed) setLoading(false);
      }, { once: true });
    }).catch(() => {
      if (!closed) onError();
    });

    return () => {
      closed = true;
      window.clearTimeout(timeout);
      mount.replaceChildren();
    };
  }, [baseUrl, magnet, path, title, onError, hostId]);

  return (
    <>
      <div id={hostId} ref={host} className="absolute inset-0 [&_iframe]:block [&_iframe]:size-full [&_iframe]:border-0" />
      {loading ? (
        <div role="status" className="absolute inset-0 grid place-content-center bg-[#141816] text-sm text-white">
          <span className="flex items-center gap-2"><LoaderCircle className="size-4 motion-safe:animate-spin" /> Opening Webtor…</span>
        </div>
      ) : null}
    </>
  );
}

export function TorrentPlayer({ baseUrl, hash, magnet, title }: { baseUrl: string; hash: string; magnet: string; title: string }) {
  const [status, setStatus] = useState<"idle" | "open" | "error">("idle");
  const [lookup, setLookup] = useState<"idle" | "checking" | "done" | "error" | "timeout">("idle");
  const [expanded, setExpanded] = useState(false);
  const [files, setFiles] = useState<TorrentFile[]>([]);
  const [selectedPath, setSelectedPath] = useState("");
  const [matchingPage, setMatchingPage] = useState<string>();
  const open = status === "open";
  const hasExecutable = files.some(({ kind }) => kind === "executable");
  const totalSize = files.every(({ sizeBytes }) => sizeBytes != null)
    ? files.reduce((total, { sizeBytes }) => total + (sizeBytes ?? 0), 0)
    : undefined;
  const contentsId = useId();
  const returnFocus = useRef(false);
  const disclosure = useRef<HTMLButtonElement>(null);
  const lookupRequest = useRef<AbortController | null>(null);
  const fail = useCallback(() => {
    returnFocus.current = true;
    setStatus("error");
  }, []);

  useEffect(() => {
    if (returnFocus.current) {
      disclosure.current?.focus();
      returnFocus.current = false;
    }
  }, [status]);

  useEffect(() => () => lookupRequest.current?.abort(), []);

  async function browseFiles() {
    if (lookupRequest.current) return;
    const controller = new AbortController();
    lookupRequest.current = controller;
    const timeout = AbortSignal.timeout(24_000);
    setLookup("checking");
    try {
      const response = await fetch("/api/torrents/videos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: hash }),
        signal: AbortSignal.any([controller.signal, timeout]),
      });
      if (response.status === 504) {
        setLookup("timeout");
        return;
      }
      if (!response.ok) throw new Error("File lookup failed");
      const { files }: { files: TorrentFile[] } = await response.json();
      if (controller.signal.aborted) return;
      setFiles(files);
      setLookup("done");
    } catch {
      if (!controller.signal.aborted) setLookup(timeout.aborted ? "timeout" : "error");
    } finally {
      lookupRequest.current = null;
    }
  }

  function toggleContents() {
    setExpanded(!expanded);
    if (!expanded && lookup === "idle") void browseFiles();
    if (expanded && open) setStatus("idle");
  }

  function openPlayer(path: string) {
    const page = new URL(window.location.href);
    const webtor = new URL(baseUrl);
    if (
      webtor.protocol === "http:" && page.protocol === "http:" &&
      LOOPBACK_HOSTS.has(page.hostname) && LOOPBACK_HOSTS.has(webtor.hostname) &&
      page.hostname !== webtor.hostname
    ) {
      page.hostname = webtor.hostname;
      setMatchingPage(page.href);
      return;
    }
    returnFocus.current = true;
    setSelectedPath(path);
    setStatus("open");
  }

  return (
    <section className="overflow-hidden rounded-lg border border-rule bg-card">
      <div className="flex items-center gap-2">
        <h2 className="min-w-0 flex-1">
          <button
            ref={disclosure}
            type="button"
            aria-label="Torrent contents"
            aria-expanded={expanded}
            aria-controls={contentsId}
            aria-describedby={lookup === "done" ? `${contentsId}-summary` : undefined}
            onClick={toggleContents}
            className="flex min-h-12 w-full items-center gap-2 px-4 py-2.5 text-left text-sm font-semibold hover:bg-accent focus-visible:outline focus-visible:-outline-offset-2 sm:px-5"
          >
            <Folder aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.75} />
            <span className="min-w-0 flex-1">
              <span className="block">Torrent contents</span>
              {lookup === "done" ? (
                <span id={`${contentsId}-summary`} className="mt-0.5 block text-xs font-normal text-muted-foreground">
                  {files.length} {files.length === 1 ? "file" : "files"}
                  {totalSize === undefined ? null : ` · ${totalSize === 0 ? "0 B" : formatSize(totalSize)}`}
                </span>
              ) : null}
            </span>
            <ChevronDown aria-hidden="true" className={`size-4 shrink-0 text-muted-foreground ${expanded ? "rotate-180" : ""}`} />
          </button>
        </h2>
        {open ? (
          <Button className="mr-3" variant="ghost" size="sm" type="button" onClick={() => {
            returnFocus.current = true;
            setStatus("idle");
          }}>
            <X aria-hidden="true" /> Close player
          </Button>
        ) : null}
      </div>
      <div id={contentsId} hidden={!expanded}>
        {lookup !== "done" ? (
          <div className="flex flex-wrap items-center gap-3 border-t border-rule px-4 py-3 sm:px-5">
            {lookup === "checking" ? (
              <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
                <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" /> Fetching torrent metadata…
              </p>
            ) : null}
            {lookup === "error" || lookup === "timeout" ? (
              <>
                <p role="alert" className="text-sm text-muted-foreground">
                  {lookup === "timeout" ? "File lookup timed out. Try again or use the magnet link." : "Webtor couldn’t read the file list."}
                </p>
                <Button type="button" size="sm" variant="outline" onClick={() => {
                  disclosure.current?.focus();
                  void browseFiles();
                }}>Retry</Button>
              </>
            ) : null}
          </div>
        ) : (
          <>
            {hasExecutable ? (
              <div role="alert" className="flex gap-2.5 border-t border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100 sm:px-5">
                <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                <div>
                  <p className="font-semibold">Windows executable found</p>
                  <p className="mt-0.5 text-xs leading-relaxed">This torrent contains an .exe file. If you didn&apos;t expect it, don&apos;t run the executable.</p>
                </div>
              </div>
            ) : null}
            {matchingPage ? (
              <p role="status" className="border-t border-rule px-4 py-3 text-sm sm:px-5">
                Open this page on the same hostname as Webtor. <a className="underline underline-offset-4" href={matchingPage} ref={(link) => link?.focus()}>Open on {new URL(matchingPage).hostname}</a>
              </p>
            ) : null}
            {status === "error" ? <p role="alert" className="flex items-center gap-2 border-t border-rule px-4 py-3 text-sm sm:px-5"><CircleAlert aria-hidden="true" className="size-4 shrink-0" /> Webtor couldn’t open this stream. Try again.</p> : null}
            {open ? (
              <div className="relative aspect-video min-h-60 overflow-hidden bg-[#141816]">
                <WebtorFrame key={selectedPath} baseUrl={baseUrl} magnet={magnet} path={selectedPath} title={title} onError={fail} />
              </div>
            ) : null}
            {files.length ? (
              <TorrentFileBrowser files={files} playingPath={open ? selectedPath : undefined} onPlay={openPlayer} />
            ) : <p className="border-t border-rule px-4 py-3 text-sm text-muted-foreground sm:px-5">No files found in this torrent.</p>}
          </>
        )}
      </div>
    </section>
  );
}
