"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

const COLLAPSED_HEIGHT = 224; // px — matches the old max-h-56 (14rem) clamp.

type Phase = "collapsed" | "expanding" | "expanded" | "collapsing";

export function DescriptionDisclosure({ html }: { html: string }) {
  const contentRef = useRef<HTMLDivElement>(null);
  // Start assuming the content clamps so the first paint matches the old
  // behavior; the effect below corrects short descriptions after mount.
  const [overflowing, setOverflowing] = useState(true);
  const [phase, setPhase] = useState<Phase>("collapsed");
  const [targetHeight, setTargetHeight] = useState<number | null>(null);

  useEffect(() => {
    const content = contentRef.current;
    if (!content) return;
    setOverflowing(content.scrollHeight > COLLAPSED_HEIGHT);
    // Re-measure while resting open so a stale pixel height can never clip.
    setTargetHeight((current) => (current !== null ? content.scrollHeight : current));
  }, [html]);

  const expanded = phase === "expanded" || phase === "expanding";

  function toggle(): void {
    const content = contentRef.current;
    if (!content) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setTargetHeight(null);
      setPhase(expanded ? "collapsed" : "expanded");
      return;
    }

    switch (phase) {
      case "collapsed":
        setTargetHeight(content.scrollHeight);
        setPhase("expanding");
        break;
      case "expanding":
      case "expanded":
        setTargetHeight(COLLAPSED_HEIGHT);
        setPhase("collapsing");
        break;
      case "collapsing":
        setTargetHeight(content.scrollHeight);
        setPhase("expanding");
        break;
    }
  }

  const maxHeight =
    phase === "collapsed" && !overflowing
      ? undefined
      : phase === "collapsing"
        ? COLLAPSED_HEIGHT
        : (targetHeight ?? undefined);

  return (
    <div className="rounded-md border border-rule bg-background p-3">
      <div
        ref={contentRef}
        onTransitionEnd={(event) => {
          if (event.target !== event.currentTarget || event.propertyName !== "max-height") return;
          setPhase((current) =>
            current === "expanding" ? "expanded" : current === "collapsing" ? "collapsed" : current,
          );
        }}
        style={{ maxHeight }}
        className="overflow-hidden whitespace-pre-wrap break-words font-mono text-[11px] leading-[1.55] text-foreground text-pretty transition-[max-height] duration-[250ms] ease-out-strong [&_a]:underline [&_a]:underline-offset-2 [&_br]:leading-5"
        dangerouslySetInnerHTML={{ __html: html }}
      />
      {overflowing ? (
        <div className="mt-2 flex justify-end border-t border-rule pt-2">
          <button
            type="button"
            aria-expanded={expanded}
            onClick={toggle}
            className="inline-flex h-8 items-center gap-1.5 rounded-sm px-2 text-[11px] text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-foreground"
          >
            {expanded ? "Show less" : "Show more"}
            {expanded ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />}
          </button>
        </div>
      ) : null}
    </div>
  );
}
