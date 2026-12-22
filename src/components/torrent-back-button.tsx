"use client";

import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";

export function TorrentBackButton({ fallbackHref }: { fallbackHref: string }) {
  const router = useRouter();

  function goBack() {
    // History length can include a blank tab or forward entries.
    const { navigation } = window as Window & { navigation?: { canGoBack: boolean } };
    if (navigation?.canGoBack ?? window.history.length > 1) {
      router.back();
    } else {
      router.replace(fallbackHref);
    }
  }

  return (
    <button
      type="button"
      onClick={goBack}
      className="inline-flex cursor-pointer items-center gap-1.5 hover:text-foreground hover:underline hover:underline-offset-4"
    >
      <ArrowLeft aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
      Back
    </button>
  );
}
