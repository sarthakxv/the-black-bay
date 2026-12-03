"use client";

import { useEffect, useState } from "react";
import { notFound } from "next/navigation";
import { ErrorState } from "@/components/error-state";
import { IndexLoading } from "@/components/index-loading";
import { TorrentDetailContent } from "@/components/torrent-detail-content";
import { ApiError, BROWSER_PROXY_OPTIONS, fetchJson } from "@/lib/http";
import { buildMagnetUri, torrentDetailJsonSchema, type TorrentDetail } from "@/lib/torrent-model";

type State =
  | { status: "loading" }
  | { status: "success"; detail: TorrentDetail }
  | { status: "not-found" }
  | { status: "error" };

export function BrowserDetailFallback({ id, magnetTrackers, webtorUrl }: {
  id: string;
  magnetTrackers: string[];
  webtorUrl?: string;
}) {
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    fetchJson(`/api/torrents/detail?id=${id}`, torrentDetailJsonSchema, {
      ...BROWSER_PROXY_OPTIONS, signal,
    })
      .then((detail) => {
        if (!signal.aborted) setState({ status: "success", detail });
      })
      .catch((error: unknown) => {
        if (signal.aborted) return;
        setState({ status: error instanceof ApiError && error.status === 404 ? "not-found" : "error" });
      });
    return () => controller.abort();
  }, [id]);

  if (state.status === "loading") {
    return <IndexLoading className="flex-1" retrying />;
  }

  if (state.status === "not-found") notFound();

  if (state.status === "error") {
    return (
      <ErrorState
        title="Could not load torrent"
        message="The index did not respond. Go back and try again."
      />
    );
  }

  return <TorrentDetailContent detail={state.detail} magnet={buildMagnetUri(state.detail, magnetTrackers)} webtorUrl={webtorUrl} />;
}
