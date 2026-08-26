"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";

export function DescriptionDisclosure({ html }: { html: string }) {
  const contentRef = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [overflowing, setOverflowing] = useState(false);

  useEffect(() => {
    const content = contentRef.current;
    if (!content) return;
    setOverflowing(content.scrollHeight > 224);
  }, [html]);

  return (
    <div className="rounded-md border border-rule bg-background p-3">
      <div
        ref={contentRef}
        className={cn(
          "whitespace-pre-wrap break-words font-mono text-[11px] leading-[1.55] text-foreground text-pretty [&_a]:underline [&_a]:underline-offset-2 [&_br]:leading-5",
          !expanded && "max-h-56 overflow-hidden",
        )}
        dangerouslySetInnerHTML={{ __html: html }}
      />
      {overflowing ? (
        <div className="mt-2 flex justify-end border-t border-rule pt-2">
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => setExpanded((current) => !current)}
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
