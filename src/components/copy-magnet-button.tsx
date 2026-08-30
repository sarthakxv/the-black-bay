"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";

function legacyCopy(text: string): void {
  const area = document.createElement("textarea");
  area.value = text;
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  document.execCommand("copy");
  document.body.removeChild(area);
}

export function CopyTextButton({
  text,
  label,
  compact = false,
}: {
  text: string;
  label: string;
  compact?: boolean;
}) {
  const [copied, setCopied] = useState(false);

  async function copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      legacyCopy(text);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  }

  const Icon = copied ? Check : Copy;
  return (
    <button
      type="button"
      onClick={() => void copy()}
      aria-label={compact ? (copied ? `${label} copied` : label) : undefined}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-md outline-none transition-[color,background-color,border-color,box-shadow,transform] duration-150 ease-out active:scale-[0.97]",
        compact
          ? "size-8 shrink-0 text-muted-foreground hover:bg-accent hover:text-foreground"
          : "h-9 bg-primary px-3.5 text-[12px] font-medium text-primary-foreground hover:bg-primary/90",
      )}
    >
      <Icon
        className={cn(
          "size-3.5 animate-in fade-in zoom-in-95 duration-150",
          copied && compact && "text-seed",
        )}
        strokeWidth={1.75}
      />
      {compact ? null : (
        <span className="grid">
          <span
            aria-hidden={copied || undefined}
            className={cn("col-start-1 row-start-1 transition-opacity duration-150 ease-out", copied ? "opacity-0" : "opacity-100")}
          >
            {label}
          </span>
          <span
            aria-hidden={copied ? undefined : true}
            className={cn("col-start-1 row-start-1 transition-opacity duration-150 ease-out", copied ? "opacity-100" : "opacity-0")}
          >
            Copied
          </span>
        </span>
      )}
      <span className="sr-only" role="status" aria-live="polite">
        {copied ? `${label} copied` : ""}
      </span>
    </button>
  );
}

export function CopyMagnetButton({ magnet }: { magnet: string }) {
  return <CopyTextButton text={magnet} label="Copy magnet" />;
}
