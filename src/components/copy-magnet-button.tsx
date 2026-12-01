"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";

function legacyCopy(text: string): boolean {
  const previousFocus = document.activeElement;
  const area = document.createElement("textarea");
  area.value = text;
  area.readOnly = true;
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  try {
    area.select();
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    area.remove();
    if (previousFocus instanceof HTMLElement) previousFocus.focus({ preventScroll: true });
  }
}

async function copyToClipboard(text: string): Promise<boolean> {
  if (navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // The legacy method can still work when the asynchronous clipboard is denied.
    }
  }
  return legacyCopy(text);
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
  const [manualCopyOpen, setManualCopyOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const resetTimer = useRef<number>(undefined);
  const dialogId = useId();
  useEffect(() => () => window.clearTimeout(resetTimer.current), []);

  async function copy(): Promise<void> {
    const success = await copyToClipboard(text);
    window.clearTimeout(resetTimer.current);
    setCopied(success);
    if (!success) {
      setManualCopyOpen(true);
      return;
    }
    resetTimer.current = window.setTimeout(() => setCopied(false), 1500);
  }

  const Icon = copied ? Check : Copy;
  return (
    <>
      <button
        ref={button}
        type="button"
        onClick={() => void copy()}
        aria-label={compact ? label : undefined}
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
          {copied ? "Copied to clipboard" : ""}
        </span>
      </button>
      {manualCopyOpen ? (
        <dialog
          aria-labelledby={dialogId}
          aria-describedby={`${dialogId}-description`}
          className="m-auto w-[calc(100%-2rem)] max-w-md rounded-md border border-rule bg-card p-4 text-left text-foreground shadow-lg backdrop:bg-black/50"
          ref={(element) => {
            if (element && !element.open) element.showModal();
          }}
          onClose={() => {
            setManualCopyOpen(false);
            button.current?.focus();
          }}
        >
          <h2 id={dialogId} className="text-base font-semibold">Copy manually</h2>
          <p id={`${dialogId}-description`} className="mt-2 text-[13px] text-muted-foreground">
            Automatic copy failed. Select and copy the text below.
          </p>
          <textarea
            aria-label={label}
            className="mt-3 min-h-20 w-full rounded-sm border border-input bg-background p-2 font-mono text-[12px]"
            readOnly
            value={text}
            onFocus={(event) => event.currentTarget.select()}
          />
          <form method="dialog" className="mt-3 flex justify-end">
            <button type="submit" className="rounded-sm border border-rule px-3 py-1.5 text-[12px]">Close</button>
          </form>
        </dialog>
      ) : null}
    </>
  );
}

export function CopyMagnetButton({ magnet }: { magnet: string }) {
  return <CopyTextButton text={magnet} label="Copy magnet" />;
}
