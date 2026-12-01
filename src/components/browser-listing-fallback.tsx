"use client";

import { useEffect, useState } from "react";
import { ErrorState } from "@/components/error-state";
import { IndexLoading } from "@/components/index-loading";
import { TorrentList } from "@/components/torrent-list";
import { TorrentTable } from "@/components/torrent-table";
import { BROWSER_PROXY_OPTIONS, fetchJson } from "@/lib/http";
import {
  buildMagnetUri,
  torrentSummaryJsonSchema,
  type TorrentSummary,
} from "@/lib/torrent-model";

type Props =
  | {
      kind: "trending";
      category: number | "all";
      generatedAt: number;
    }
  | {
      kind: "top";
      category: number | "all";
      generatedAt: number;
      magnetTrackers: string[];
    }
  | {
      kind: "search";
      category: number;
      generatedAt: number;
      paginationBase: string;
      page: number;
      query: string;
    };

type State =
  | { status: "loading" }
  | { status: "success"; torrents: TorrentSummary[] }
  | { status: "error" };

function loadTop(category: number | "all", signal: AbortSignal): Promise<TorrentSummary[]> {
  return fetchJson(`/api/torrents/top?category=${category}`, torrentSummaryJsonSchema.array(), {
    ...BROWSER_PROXY_OPTIONS, signal,
  });
}

function loadSearch(query: string, category: number, signal: AbortSignal): Promise<TorrentSummary[]> {
  return fetchJson(
    `/api/torrents/search?q=${encodeURIComponent(query)}&cat=${category}`,
    torrentSummaryJsonSchema.array(),
    { ...BROWSER_PROXY_OPTIONS, signal },
  );
}

export function BrowserListingFallback(props: Props) {
  const [state, setState] = useState<State>({ status: "loading" });
  const { category, generatedAt, kind } = props;
  const query = props.kind === "search" ? props.query : "";

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const request = kind === "search"
      ? loadSearch(query, category, signal)
      : loadTop(category, signal);

    request.then(
      (torrents) => {
        if (!signal.aborted) setState({ status: "success", torrents });
      },
      () => {
        if (!signal.aborted) setState({ status: "error" });
      },
    );

    return () => controller.abort();
  }, [category, kind, query]);

  if (state.status === "loading") {
    return <IndexLoading className="border-y border-rule" retrying />;
  }

  if (state.status === "error") return <ErrorState />;

  if (kind === "trending") {
    return (
      <TorrentTable
        torrents={state.torrents.slice(0, 10)}
        variant="trending"
        generatedAt={generatedAt}
      />
    );
  }

  if (kind === "search") {
    if (state.torrents.length === 0) {
      return (
        <div className="py-8">
          <p className="font-medium">No torrents found for “{query}”</p>
          <p className="mt-1 text-[13px] text-muted-foreground">Try another search or category.</p>
        </div>
      );
    }

    return (
      <TorrentList
        torrents={state.torrents}
        paginationBase={props.paginationBase}
        page={props.page}
        generatedAt={generatedAt}
      />
    );
  }

  const magnetById = Object.fromEntries(
    state.torrents.map((torrent) => [torrent.id, buildMagnetUri(torrent, props.magnetTrackers)]),
  );

  return (
    <TorrentList
      torrents={state.torrents}
      variant="ranking"
      generatedAt={generatedAt}
      magnetById={magnetById}
    />
  );
}
