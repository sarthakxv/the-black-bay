"use client";

import { useEffect, useState } from "react";
import { ErrorState } from "@/components/error-state";
import { TorrentDetailContent } from "@/components/torrent-detail-content";
import { torrentDetailJsonSchema, type TorrentDetail } from "@/lib/torrent-model";

type State =
  | { status: "loading" }
  | { status: "success"; detail: TorrentDetail }
  | { status: "error" };

export function BrowserDetailFallback({ id }: { id: number }) {
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    let active = true;
    fetch(`/api/apibay/detail?id=${id}`)
      .then(async (response) => {
        if (!response.ok) throw new Error(`detail HTTP ${response.status}`);
        return torrentDetailJsonSchema.parse(await response.json());
      })
      .then((detail) => {
        if (active) setState({ status: "success", detail });
      })
      .catch(() => {
        if (active) setState({ status: "error" });
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (state.status === "loading") {
    return (
      <div className="border-y border-rule py-8" role="status" aria-live="polite">
        <p className="font-semibold">Connecting to the index…</p>
        <p className="mt-1 text-[13px] text-muted-foreground text-pretty">
          Retrying the detail endpoint from the edge.
        </p>
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <ErrorState
        title="Could not load torrent"
        message="The detail endpoint did not respond. Go back and try again."
      />
    );
  }

  return <TorrentDetailContent detail={state.detail} />;
}
