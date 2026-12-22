"use client";

import { createContext, useContext, useEffect, useRef } from "react";
import { ADULT_COOKIE } from "@/lib/content-preference";
import { Button } from "@/components/ui/button";

export const AdultContentContext = createContext(false);

export function ContentProvider({ enabled, children }: { enabled: boolean; children: React.ReactNode }) {
  return <AdultContentContext.Provider value={enabled}>{children}</AdultContentContext.Provider>;
}

export function ContentPreference() {
  const enabled = useContext(AdultContentContext);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    // Recheck restored pages and other tabs after a preference change.
    function sync() {
      const current = document.cookie.split("; ").includes(`${ADULT_COOKIE}=on`);
      if (current !== enabled) window.location.reload();
    }
    window.addEventListener("pageshow", sync);
    window.addEventListener("focus", sync);
    return () => {
      window.removeEventListener("pageshow", sync);
      window.removeEventListener("focus", sync);
    };
  }, [enabled]);

  function toggle() {
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${ADULT_COOKIE}=${enabled ? "; Max-Age=0" : "on"}; Path=/; SameSite=Lax${secure}`;
    // Discard prefetched pages and cached router state from the previous preference.
    window.location.reload();
  }

  return (
    <>
      <button
        type="button"
        aria-label={enabled ? "Adult content on" : "Adult content off"}
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
        className="h-8 rounded-sm border border-rule-strong px-1.5 text-xs text-muted-foreground hover:bg-accent aria-pressed:bg-foreground aria-pressed:text-background"
        aria-pressed={enabled}
      >
        18+
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="content-title"
        className="m-auto w-[min(24rem,90vw)] rounded-lg border border-rule bg-card p-5 text-foreground shadow-lg backdrop:bg-black/40"
      >
        <h2 id="content-title" className="text-lg font-semibold">Adult content</h2>
        <p className="my-4 text-sm leading-relaxed text-muted-foreground">
          {enabled
            ? "Adult categories and direct links are enabled for this browser session."
            : "Show adult categories and allow direct links to adult listings for this browser session. General results stay filtered."}
        </p>
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="outline" size="sm" onClick={() => dialog.current?.close()}>Cancel</Button>
          <Button size="sm" onClick={toggle}>{enabled ? "Hide adult content" : "Show adult content"}</Button>
        </div>
      </dialog>
    </>
  );
}
