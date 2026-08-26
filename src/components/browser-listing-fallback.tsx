"use client";

import { useEffect, useState } from "react";
import { ErrorState } from "@/components/error-state";
import { TorrentList } from "@/components/torrent-list";
import { TorrentTable } from "@/components/torrent-table";
import {
  buildMagnetUri,
  listingsFromPayload,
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

function precompiledUrl(category: number | "all"): string {
  return `https://apibay.org/precompiled/data_top100_${category}.json`;
}

async function loadTop(category: number | "all"): Promise<TorrentSummary[]> {
  try {
    const direct = await fetch(precompiledUrl(category), {
      headers: { accept: "application/json" },
    });
    if (direct.ok) {
      const payload: unknown = await direct.json();
      return listingsFromPayload(payload);
    }
  } catch {
    // Precompiled is CORS-open on some origins; if the browser can't read it, use the same-origin edge route.
  }

  const viaEdge = await fetch(`/api/apibay/top?category=${category}`);
  if (!viaEdge.ok) throw new Error(`top HTTP ${viaEdge.status}`);
  return torrentSummaryJsonSchema.array().parse(await viaEdge.json());
}

async function loadSearch(query: string, category: number): Promise<TorrentSummary[]> {
  const viaEdge = await fetch(
    `/api/apibay/search?q=${encodeURIComponent(query)}&cat=${category}`,
  );
  if (!viaEdge.ok) throw new Error(`search HTTP ${viaEdge.status}`);
  return torrentSummaryJsonSchema.array().parse(await viaEdge.json());
}

export function BrowserListingFallback(props: Props) {
  const [state, setState] = useState<State>({ status: "loading" });
  const { category, generatedAt, kind } = props;
  const query = props.kind === "search" ? props.query : "";
  const searchCategory = props.kind === "search" ? props.category : 0;

  useEffect(() => {
    let active = true;
    const request = kind === "search" ? loadSearch(query, searchCategory) : loadTop(category);

    request.then(
      (torrents) => {
        if (active) setState({ status: "success", torrents });
      },
      () => {
        if (active) setState({ status: "error" });
      },
    );

    return () => {
      active = false;
    };
  }, [category, kind, query, searchCategory]);

  if (state.status === "loading") {
    return (
      <div className="border-y border-rule py-8" role="status" aria-live="polite">
        <p className="font-semibold">Connecting to the index…</p>
        <p className="mt-1 text-[13px] text-muted-foreground text-pretty">
          The server could not reach the index. Retrying from your browser.
        </p>
      </div>
    );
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
    state.torrents.map((torrent) => [torrent.id, buildMagnetUri(torrent)]),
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
