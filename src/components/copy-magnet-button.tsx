"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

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

export function CopyMagnetButton({ magnet }: { magnet: string }) {
  const [copied, setCopied] = useState(false);

  async function copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(magnet);
    } catch {
      legacyCopy(magnet);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <Button variant="secondary" onClick={() => void copy()}>
      {copied ? "Copied!" : "Copy magnet"}
    </Button>
  );
}
